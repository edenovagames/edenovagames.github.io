// 문의 작성 페이지의 '문의 보내기'를 받아 Spacemail 로 보낸다(Cloudflare Worker).
// 문의 메일은 아래 여섯 별칭으로만 간다. 방문자가 적은 주소로는 정해진 문구의 접수 확인만 보낸다.
// 방문자가 쓴 글은 되돌려 보내지 않고, 같은 주소로는 잠깐 사이에 여러 번 보내지 않는다(남의 주소를 적는 남용 대비).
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
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('SMTP timeout')), 20000); }),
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
      const raw = await request.text();
      if (raw.length > 100000) return reply(413, { error: 'invalid' });
      data = JSON.parse(raw);
    } catch {
      return reply(400, { error: 'invalid' });
    }
    const { type, replyTo, subject, body, token, website } = data || {};
    const lang = data?.lang === 'ko' ? 'ko' : 'en';
    if (![type, replyTo, subject, body, token].every(v => typeof v === 'string')
      || !TYPES.includes(type) || replyTo.length > 254 || !EMAIL.test(replyTo)
      || !subject.trim() || subject.length > 250 || !body.trim() || body.length > 20000) {
      return reply(400, { error: 'invalid' });
    }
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
        date,
        id: crypto.randomUUID(),
      });
      // 문의는 이미 접수됐다. 접수 확인이 실패해도 방문자에게는 성공이다.
      ctx.waitUntil(acknowledge(env, replyTo, {
        fromName: 'Edenova Games',
        to: replyTo,
        replyTo: `${type}@edenovagames.com`,
        ...autoReply({ type, lang, ticket, date }),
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
