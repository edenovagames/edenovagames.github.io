// 문의 작성 페이지의 '문의 보내기'를 받아 Spacemail 로 보낸다(Cloudflare Worker).
// 문의 메일은 아래 여섯 별칭으로만 간다. 방문자가 적은 주소로는 정해진 문구의 접수 확인만 보낸다.
// 방문자가 쓴 글과 첨부 파일은 되돌려 보내지 않고, 같은 주소로는 잠깐 사이에 여러 번 보내지 않는다(남의 주소를 적는 남용 대비).
//
// 요청 본문은 [글 JSON][파일 1][파일 2]… 이고, JSON 의 바이트 수는 주소의 ?head= 에 온다(없으면 전체가 JSON).
// 파일은 브라우저가 이미 base64 로 바꿔 보낸다. 여기서는 그 내용을 읽지 않고 메일 서버로 흘려보내기만 한다.
// 무료 플랜의 Worker 는 요청당 CPU 10ms 까지다. Worker 는 출처와 크기만 보고 요청을 그대로 넘기고, 나머지는 한도가 30초인
// Durable Object(Mailer)가 한다. 저장소는 쓰지 않으며 요청마다 새로 만들어 쓰고 버린다.
//
// 비밀 값(Cloudflare 에만 저장, 저장소에 적지 않는다):
//   SMTP_USER        Spacemail 메일함 주소(별칭이 아닌 로그인 주소)
//   SMTP_PASSWORD    그 메일함 비밀번호
//   TURNSTILE_SECRET Turnstile 위젯의 비밀 키
import { connect } from 'cloudflare:sockets';
import { DurableObject } from 'cloudflare:workers';
import { sendMail } from './smtp.js';
import { autoReply, inquiryMail, ticketId } from './templates.js';

const ORIGIN = 'https://edenovagames.com';
const TYPES = ['support', 'contact', 'business', 'billing', 'security', 'privacy'];
const NO_REPLY = /^(no-?reply|mailer-daemon|postmaster|bounces?)@/i;
// 우리 이름이 들어간 도메인은 답장받을 주소로 받지 않는다(TLD·하위 도메인·대소문자 무관). contact.js 도 같은 규칙으로 미리 알린다.
const OWN_DOMAIN = /@.*edenovagames/i;
// @ 앞이 우리 이름인 주소도 도메인과 상관없이 받지 않는다. 점을 넣거나 + 를 붙인 표기도 같은 이름으로 본다(Gmail 등에서 같은 메일함이다).
const OWN_NAME = new RegExp('^\\.*' + 'edenovagames'.split('').join('\\.*') + '\\.*(\\+[^@]*)?@', 'i');
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

// 첨부할 수 있는 이미지·문서 형식. 메일에 적는 형식은 방문자의 말이 아니라 확장자로 정한다.
const OCTET = 'application/octet-stream';
const OFFICE = 'application/vnd.openxmlformats-officedocument';
const FILE_TYPES = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', heic: 'image/heic', heif: 'image/heif',
  pdf: 'application/pdf', txt: OCTET, log: OCTET, md: OCTET, csv: OCTET, rtf: 'application/rtf',
  doc: 'application/msword', docx: `${OFFICE}.wordprocessingml.document`,
  xls: 'application/vnd.ms-excel', xlsx: `${OFFICE}.spreadsheetml.sheet`,
  ppt: 'application/vnd.ms-powerpoint', pptx: `${OFFICE}.presentationml.presentation`,
  odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet', odp: 'application/vnd.oasis.opendocument.presentation',
  hwp: 'application/x-hwp', hwpx: 'application/hwp+zip',
};
const MAX_FILES = 5;
// 파일 합계 30MB 를 76자마다 줄을 나눈 base64 로 바꾼 길이와, 글 JSON 의 한도.
const MAX_FILE_DATA = 43_100_000;
const MAX_HEAD = 200_000;

// 메일에 넣을 첨부 목록. 받을 수 없는 것이 하나라도 있거나 크기의 합이 올라오는 양(total)과 다르면 null.
function attachments(files = [], total) {
  if (!Array.isArray(files) || files.length > MAX_FILES) return null;
  let size = 0;
  const list = [];
  for (const file of files) {
    const { name, size: bytes } = file || {};
    if (typeof name !== 'string' || name.length > 1000 || !Number.isSafeInteger(bytes) || bytes <= 0) return null;
    size += bytes;
    // 제어 문자와 경로 글자는 바꾸고, 머리글 한 줄에 들어가게 이름을 줄인다.
    const clean = name.replace(/[\p{C}\\/:*?"<>|]/gu, '_').trim();
    const dot = clean.lastIndexOf('.');
    const extension = clean.slice(dot + 1).toLowerCase();
    if (dot < 0 || !Object.hasOwn(FILE_TYPES, extension)) return null;
    const stem = Array.from(clean.slice(0, dot)).slice(0, 60).join('') || 'file';
    list.push({ name: `${stem}.${extension}`, type: FILE_TYPES[extension], size: bytes });
  }
  return size === total ? list : null;
}

async function human(token, secret, ip) {
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  return (await response.json()).success === true;
}

// 첨부 파일은 다 올라오기 전부터 흘려보낼 수 있으므로 브라우저의 제한 시간(3분)만큼 기다린다.
async function deliver(env, mail) {
  // SMTP_HOST / SMTP_PORT / SMTP_TLS 는 내 PC 시험에서만 쓴다.
  const socket = connect(
    { hostname: env.SMTP_HOST || 'mail.spacemail.com', port: Number(env.SMTP_PORT || 465) },
    { secureTransport: env.SMTP_TLS === 'off' ? 'off' : 'on', allowHalfOpen: false });
  let timer;
  try {
    await Promise.race([
      sendMail(socket, { user: env.SMTP_USER, password: env.SMTP_PASSWORD, from: env.SMTP_USER, ...mail }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('SMTP timeout')), mail.attachments?.length ? 180000 : 20000); }),
    ]);
  } finally {
    clearTimeout(timer);
    socket.close().catch(() => {});
  }
}

async function acknowledge(env, to, mail) {
  if (NO_REPLY.test(to)) return;
  if (env.REPLY_LIMIT && !(await env.REPLY_LIMIT.limit({ key: to.toLowerCase() })).success) return;
  await deliver(env, mail);
}

const allowed = env => env.ORIGIN || ORIGIN;
const replier = env => (status, data) => new Response(data && JSON.stringify(data), {
  status,
  headers: {
    'access-control-allow-origin': allowed(env),
    'access-control-allow-methods': 'POST',
    'access-control-allow-headers': 'content-type',
    'content-type': 'application/json',
  },
});

// 글 JSON 과 파일 내용의 바이트 수.
function sizes(request) {
  const length = Number(request.headers.get('content-length'));
  const head = Number(new URL(request.url).searchParams.get('head') ?? length);
  return { head, rest: length - head };
}

export default {
  async fetch(request, env) {
    const reply = replier(env);
    if (request.headers.get('origin') !== allowed(env)) return reply(403, { error: 'origin' });
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405, { error: 'method' });
    const { head, rest } = sizes(request);
    if (!Number.isSafeInteger(head) || head <= 0 || !(rest >= 0)) return reply(400, { error: 'invalid' });
    if (head > MAX_HEAD || rest > MAX_FILE_DATA) return reply(413, { error: 'invalid' });
    return env.MAILER.get(env.MAILER.newUniqueId()).fetch(request);
  },
};

export class Mailer extends DurableObject {
  // 보내다 실패하면 메일 서버와의 연결이 남는다. 이 객체는 Worker 와 달리 요청 뒤에도 살아 있고 socket.close() 로는 닫히지 않는다.
  // 답이 나간 뒤 객체를 끝내 연결도 닫는다. 요청마다 새로 만든 객체라 다른 문의에는 영향이 없다.
  fail(message) {
    console.error(message);
    this.ctx.waitUntil(scheduler.wait(1000).then(() => this.ctx.abort('mail failed')));
  }

  async fetch(request) {
    const { env, ctx } = this;
    const reply = replier(env);
    const { head, rest } = sizes(request);
    let data;
    try {
      const reader = request.body.getReader({ mode: 'byob' });
      const { value } = await reader.readAtLeast(head, new Uint8Array(head));
      reader.releaseLock();
      data = JSON.parse(new TextDecoder().decode(value));
    } catch {
      return reply(400, { error: 'invalid' });
    }
    const { type, topic, replyTo, subject, body, token, website } = data || {};
    const lang = data?.lang === 'ko' ? 'ko' : 'en';
    if (![type, replyTo, subject, body, token].every(v => typeof v === 'string')
      || !TYPES.includes(type) || replyTo.length > 254 || !EMAIL.test(replyTo)
      || OWN_DOMAIN.test(replyTo) || OWN_NAME.test(replyTo)
      || !subject.trim() || subject.length > 250 || !body.trim() || body.length > 20000) {
      return reply(400, { error: 'invalid' });
    }
    const files = attachments(data.files, rest);
    if (!files) return reply(400, { error: 'invalid' });
    // 사람에게는 보이지 않는 칸. 채워져 있으면 자동 입력이다.
    if (website) return reply(200, { ok: true });

    try {
      if (!await human(token, env.TURNSTILE_SECRET, request.headers.get('cf-connecting-ip'))) {
        return reply(403, { error: 'spam' });
      }
      const date = new Date();
      const ticket = ticketId(date, crypto.getRandomValues(new Uint8Array(4)));
      await deliver(env, {
        fromName: 'Edenova Games Contact',
        to: `${type}@edenovagames.com`,
        replyTo,
        ...inquiryMail({ type, lang, ticket, date, replyTo, body, subject: subject.replace(/[\r\n]+/g, ' ') }),
        headers: { 'X-Edenova-Topic': type, 'X-Edenova-Ticket': ticket },
        // 방문자의 글은 길 수 있어 네이티브로 처리되는 base64 로 담는다.
        encoding: 'base64',
        attachments: files,
        upload: request.body,
        date,
        id: crypto.randomUUID(),
      });
      // 문의는 이미 접수됐다. 접수 확인이 실패해도 방문자에게는 성공이다.
      ctx.waitUntil(acknowledge(env, replyTo, {
        fromName: 'Edenova Games',
        to: replyTo,
        replyTo: `${type}@edenovagames.com`,
        ...autoReply({ type, topic, lang, ticket, date }),
        headers: { 'Auto-Submitted': 'auto-replied', 'X-Auto-Response-Suppress': 'All', 'X-Edenova-Ticket': ticket },
        date,
        id: crypto.randomUUID(),
      }).catch(error => this.fail(`auto reply: ${error.message}`)));
      return reply(200, { ok: true, ticket });
    } catch (error) {
      this.fail(error.message);
      return reply(502, { error: 'send' });
    }
  }
}
