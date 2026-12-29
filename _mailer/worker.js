// 문의 작성 페이지의 '문의 보내기'를 받아 Spacemail 로 보낸다(Cloudflare Worker).
// 문의 메일은 아래 여섯 별칭으로만 간다. 방문자가 적은 주소로는 정해진 문구의 접수 확인만 보낸다.
// 방문자가 쓴 글과 첨부 파일은 되돌려 보내지 않고, 같은 주소로는 잠깐 사이에 여러 번 보내지 않는다(남의 주소를 적는 남용 대비).
//
// 비밀 값(Cloudflare 에만 저장, 저장소에 적지 않는다):
//   SMTP_USER        Spacemail 메일함 주소(별칭이 아닌 로그인 주소)
//   SMTP_PASSWORD    그 메일함 비밀번호
//   TURNSTILE_SECRET Turnstile 위젯의 비밀 키
import { connect } from 'cloudflare:sockets';
import { sendMail } from './smtp.js';
import { autoReply, inquiryMail, ticketId } from './templates.js';

const ORIGIN = 'https://edenovagames.com';
const TYPES = ['support', 'contact', 'business', 'billing', 'security', 'privacy'];
const NO_REPLY = /^(no-?reply|mailer-daemon|postmaster|bounces?)@/i;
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
// 파일 합계 10MB 를 76자마다 줄을 나눈 base64 로 바꾼 길이와, 글까지 담은 요청 전체의 한도.
const MAX_FILE_DATA = 14_400_000;
const MAX_REQUEST = 15_000_000;

// 메일에 넣을 첨부 목록. 받을 수 없는 것이 하나라도 있으면 null.
// data 는 SMTP 본문에 그대로 들어가므로 base64 글자와 줄바꿈만 받는다.
function attachments(files = []) {
  if (!Array.isArray(files) || files.length > MAX_FILES) return null;
  let size = 0;
  const list = [];
  for (const file of files) {
    const { name, data } = file || {};
    if (typeof name !== 'string' || name.length > 1000 || typeof data !== 'string' || !data) return null;
    size += data.length;
    if (size > MAX_FILE_DATA || /[^A-Za-z0-9+/=\r\n]/.test(data)) return null;
    // 제어 문자와 경로 글자는 바꾸고, 머리글 한 줄에 들어가게 이름을 줄인다.
    const clean = name.replace(/[\p{C}\\/:*?"<>|]/gu, '_').trim();
    const dot = clean.lastIndexOf('.');
    const extension = clean.slice(dot + 1).toLowerCase();
    if (dot < 0 || !Object.hasOwn(FILE_TYPES, extension)) return null;
    const stem = Array.from(clean.slice(0, dot)).slice(0, 60).join('') || 'file';
    list.push({ name: `${stem}.${extension}`, type: FILE_TYPES[extension], data });
  }
  return list;
}

async function human(token, secret, ip) {
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  return (await response.json()).success === true;
}

async function deliver(env, mail) {
  // SMTP_HOST / SMTP_PORT / SMTP_TLS 는 내 PC 시험에서만 쓴다.
  const socket = connect(
    { hostname: env.SMTP_HOST || 'mail.spacemail.com', port: Number(env.SMTP_PORT || 465) },
    { secureTransport: env.SMTP_TLS === 'off' ? 'off' : 'on', allowHalfOpen: false });
  let timer;
  try {
    await Promise.race([
      sendMail(socket, { user: env.SMTP_USER, password: env.SMTP_PASSWORD, from: env.SMTP_USER, ...mail }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('SMTP timeout')), mail.attachments?.length ? 60000 : 20000); }),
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

export default {
  async fetch(request, env, ctx) {
    const origin = env.ORIGIN || ORIGIN;
    const reply = (status, data) => new Response(data && JSON.stringify(data), {
      status,
      headers: {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'POST',
        'access-control-allow-headers': 'content-type',
        'content-type': 'application/json',
      },
    });

    if (request.headers.get('origin') !== origin) return reply(403, { error: 'origin' });
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405, { error: 'method' });

    let data;
    try {
      if (Number(request.headers.get('content-length')) > MAX_REQUEST) return reply(413, { error: 'invalid' });
      const raw = await request.text();
      if (raw.length > MAX_REQUEST) return reply(413, { error: 'invalid' });
      data = JSON.parse(raw);
    } catch {
      return reply(400, { error: 'invalid' });
    }
    const { type, topic, replyTo, subject, body, token, website } = data || {};
    const lang = data?.lang === 'ko' ? 'ko' : 'en';
    if (![type, replyTo, subject, body, token].every(v => typeof v === 'string')
      || !TYPES.includes(type) || replyTo.length > 254 || !EMAIL.test(replyTo)
      || !subject.trim() || subject.length > 250 || !body.trim() || body.length > 20000) {
      return reply(400, { error: 'invalid' });
    }
    const files = attachments(data.files);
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
        attachments: files,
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
      }).catch(error => console.error('auto reply:', error.message)));
      return reply(200, { ok: true, ticket });
    } catch (error) {
      console.error(error.message);
      return reply(502, { error: 'send' });
    }
  },
};
