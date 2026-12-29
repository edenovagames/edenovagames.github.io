// 메일 세 가지의 문구와 모양. 각각 { subject, text, html } 을 돌려준다.
//   letter      사람이 직접 보내는 편지 (금색 · 가운데 로고 · 서명)
//   autoReply   방문자에게 가는 자동 회신 (아이보리 · '자동 회신' 배지 · 접수증)
//   inquiryMail 팀이 받는 문의 메일 (금색 · '새 문의' 배지)
// 모양은 THEME, 문구는 TEXT 를 고친 뒤 `node preview.mjs` 로 previews/ 를 다시 만든다.
// 메일 앱은 외부 CSS 와 웹 글꼴을 거의 읽지 않으므로 표와 인라인 스타일만 쓴다.
// 그러데이션을 못 읽는 앱(Windows Outlook 등)에는 같은 색의 단색 배경이 보인다.

// 방문자에게 가는 메일의 홈페이지 링크는 상단 로고 하나뿐이다. SNS·커뮤니티 초대·슬로건 같은 홍보 요소를 넣으면
// 메일 전체가 광고성 정보로 판단될 수 있다(KISA 불법스팸 방지 안내서 2026.11).
const SITE = 'https://edenovagames.com';

export const THEME = {
  backdrop: 'horizon', // 'horizon': 빛과 별이 있는 배경, 'plain': 단색
  radius: 16, // 모서리: 0 각짐 · 8 부드럽게 · 16 둥글게
  logo: { url: `${SITE}/assets/edenova-logo.png`, width: 115, height: 46 },
  // 바탕과 선은 따뜻한 먹색이다. 푸른 계열은 쓰지 않는다.
  colors: { page: '#0b0a09', sky: '#14110d', card: '#1b1a17', cardEnd: '#151412', well: '#100f0d', edge: '#302d27', text: '#f3f0e8', body: '#cdc9c1', muted: '#958f84', ink: '#14130f' },
  accents: { gold: { main: '#e6b652', soft: '#f5d38a' }, ivory: { main: '#cfc6b2', soft: '#ece6d6' } },
};
const C = THEME.colors;
const R = THEME.radius;
const FONT = "'DM Sans',Pretendard,'Apple SD Gothic Neo','Malgun Gothic',Arial,sans-serif";

export const TOPICS = {
  support: { ko: '지원', en: 'Support' },
  contact: { ko: '일반 문의', en: 'General' },
  business: { ko: '비즈니스', en: 'Business' },
  billing: { ko: '결제', en: 'Billing' },
  security: { ko: '보안', en: 'Security' },
  privacy: { ko: '개인정보', en: 'Privacy' },
};

const TEXT = {
  ko: {
    subject: ticket => `[Edenova Games] 문의를 접수했습니다 (#${ticket})`,
    badge: '자동 회신',
    safetyTitle: '안전 안내',
    title: '문의를 잘 받았습니다.',
    lead: '연락해 주셔서 감사합니다. 담당자가 확인한 뒤 이 메일 주소로 답변드리겠습니다.',
    proposalLead: '제안해 주셔서 감사합니다. 내용을 검토한 뒤, 함께할 수 있는 제안에 한해 이 메일 주소로 연락드리겠습니다.',
    ticket: '접수 번호', topic: '문의 종류', time: '접수 시각',
    more: '덧붙일 내용이 있으면 이 메일에 답장해 주세요. 제목의 접수 번호는 그대로 두시면 더 빨리 확인할 수 있습니다.',
    safety: 'Edenova Games는 메일로 비밀번호, 인증 코드, 카드 번호를 묻지 않습니다.',
    ignore: '문의하신 적이 없다면 이 메일은 무시하셔도 됩니다. 누군가 주소를 잘못 적었을 수 있습니다.',
    auto: '자동으로 보내 드리는 메일입니다.',
  },
  en: {
    subject: ticket => `[Edenova Games] We received your message (#${ticket})`,
    badge: 'AUTOMATED',
    safetyTitle: 'STAY SAFE',
    title: 'We’ve got your message.',
    lead: 'Thanks for reaching out. Our team will look into it and reply to this email address.',
    proposalLead: 'Thank you for your proposal. We will review it and contact you at this email address if it is something we can move forward on.',
    ticket: 'Reference', topic: 'Topic', time: 'Received',
    more: 'To add anything, just reply to this email. Keeping the reference number in the subject helps us find it faster.',
    safety: 'Edenova Games will never ask for your password, verification codes or card number by email.',
    ignore: 'If you didn’t contact us, you can ignore this email. Someone may have typed the wrong address.',
    auto: 'This is an automated message.',
  },
};

export const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function ticketId(date, bytes) {
  // 헷갈리는 0/O, 1/I 는 뺀다.
  const letters = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const day = date.toISOString().slice(2, 10).replace(/-/g, '');
  return `EDN-${day}-${Array.from(bytes, b => letters[b % letters.length]).join('')}`;
}

// 한국어는 한국 시각, 영어는 UTC 로 적는다.
function when(date, lang) {
  const shifted = new Date(date.getTime() + (lang === 'ko' ? 9 * 3600e3 : 0));
  return `${shifted.toISOString().slice(0, 16).replace('T', ' ')} ${lang === 'ko' ? 'KST' : 'UTC'}`;
}

const rgba = (hex, alpha) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${alpha})`;
const cell = (style, content) => `<tr><td style="${style}">${content}</td></tr>`;
const link = (href, name, color) => `<a href="${href}" style="color:${color};text-decoration:underline;">${name}</a>`;

// 바깥 배경: 위에서 번지는 빛과 작은 별. 글을 읽는 카드 안쪽에는 무늬를 두지 않는다.
function backdrop(accent) {
  if (THEME.backdrop !== 'horizon') return `background-color:${C.page};`;
  const stars = [[9, 7], [23, 16], [78, 5], [91, 19], [6, 47], [95, 58], [13, 83], [84, 90]]
    .map(([x, y]) => `radial-gradient(circle at ${x}% ${y}%,rgba(255,255,255,.55) 0,rgba(255,255,255,0) 1.6px)`);
  return `background-color:${C.page};background-image:${stars.join(',')},radial-gradient(ellipse at 50% 0%,${rgba(accent.main, .22)} 0%,${rgba(accent.main, 0)} 58%),linear-gradient(180deg,${C.sky} 0%,${C.page} 65%);`;
}

function header({ accent, badge }) {
  const logo = `<a href="${SITE}" style="text-decoration:none;"><img src="${THEME.logo.url}" width="${THEME.logo.width}" height="${THEME.logo.height}" alt="Edenova Games" style="display:block;border:0;color:${C.text};font-size:18px;font-weight:bold;"></a>`;
  // 배지가 없으면(편지) 로고를 가운데에 크게, 있으면 왼쪽 로고와 오른쪽 배지.
  const inside = badge
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td>${logo}</td><td align="right"><span style="display:inline-block;padding:6px 13px;border:1px solid ${rgba(accent.main, .45)};border-radius:${R}px;background-color:${rgba(accent.main, .13)};font-size:11px;font-weight:bold;letter-spacing:1px;color:${accent.soft};white-space:nowrap;">${escapeHtml(badge)}</span></td></tr></table>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td>${logo}</td></tr></table>`;
  return `<tr><td bgcolor="${C.well}" style="padding:${badge ? '24px 32px' : '40px 32px 34px'};border-radius:${R}px ${R}px 0 0;background-color:${C.well};background-image:radial-gradient(ellipse at 50% 100%,${rgba(accent.main, .28)} 0%,${rgba(accent.main, 0)} 68%);">${inside}</td></tr>
<tr><td height="2" bgcolor="${accent.main}" style="height:2px;font-size:0;line-height:0;background-color:${accent.main};background-image:linear-gradient(90deg,${C.card} 0%,${accent.main} 30%,${accent.soft} 50%,${accent.main} 70%,${C.card} 100%);">&nbsp;</td></tr>`;
}

function layout({ lang, preheader, accent, badge, rows, footer }) {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
</head>
<body style="margin:0;padding:0;background-color:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="${backdrop(accent)}">
<tr><td align="center" style="padding:40px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card}" style="width:100%;max-width:600px;border-collapse:separate;background-color:${C.card};background-image:linear-gradient(180deg,${C.card} 0%,${C.cardEnd} 100%);border:1px solid ${C.edge};border-radius:${R}px;box-shadow:0 30px 70px rgba(0,0,0,.65),0 0 0 6px rgba(255,255,255,.02);font-family:${FONT};text-align:left;word-break:keep-all;overflow-wrap:break-word;">
${header({ accent, badge })}
${rows}
</table>
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;font-family:${FONT};">
<tr><td align="center" style="padding:24px 24px 0;font-size:12px;line-height:1.8;color:${C.muted};">${footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function brandFooter(date) {
  // 홈페이지 링크는 상단 로고가 맡는다.
  return `&copy; ${date.getUTCFullYear()} Edenova Games`;
}

// 사람이 직접 보내는 편지. body 의 빈 줄은 문단을 나눈다.
export function letter({ lang, subject, body, name, role, email, date }) {
  const accent = THEME.accents.gold;
  const paragraphs = body.replace(/\r\n/g, '\n').trim().split(/\n{2,}/)
    .map(p => `<p style="margin:0 0 18px;">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('');
  const rows = [
    cell(`padding:36px 36px 0;font-size:24px;line-height:1.4;font-weight:bold;color:${C.text};`, escapeHtml(subject)),
    cell(`padding:20px 36px 0;font-size:15px;line-height:1.85;color:${C.body};`, paragraphs),
    cell('padding:14px 36px 38px;', `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="44" height="2" bgcolor="${accent.main}" style="width:44px;height:2px;font-size:0;line-height:0;background-color:${accent.main};">&nbsp;</td></tr></table>
<div style="margin-top:16px;font-size:15px;font-weight:bold;color:${C.text};">${escapeHtml(name)}</div>
<div style="font-size:13px;line-height:1.7;color:${C.muted};">${escapeHtml(role)}</div>
<div style="font-size:13px;line-height:1.7;">${link(`mailto:${escapeHtml(email)}`, escapeHtml(email), accent.soft)}</div>`),
  ].join('\n');
  const text = `${body.trim()}\n\n--\n${name}\n${role}\n${email}`;
  return { subject, text, html: layout({ lang, preheader: body.trim().split('\n')[0], accent, rows, footer: brandFooter(date) }) };
}

// 사업 제안·제휴·협업에는 답변을 약속하지 않는다. 플랫폼 운영사 문의에는 답해야 한다.
const PROPOSALS = ['proposal', 'partnership', 'collab'];

export function autoReply({ type, topic: subtype, lang, ticket, date }) {
  const t = TEXT[lang];
  const lead = type === 'business' && PROPOSALS.includes(subtype) ? t.proposalLead : t.lead;
  const accent = THEME.accents.ivory;
  const topic = TOPICS[type][lang];
  const fact = (name, value) => `<tr>
<td style="padding:5px 0;font-size:12px;color:${C.muted};white-space:nowrap;" width="80">${escapeHtml(name)}</td>
<td style="padding:5px 0;font-size:14px;color:${C.text};">${escapeHtml(value)}</td></tr>`;

  const rows = [
    cell(`padding:36px 32px 0;font-size:28px;line-height:1.3;font-weight:bold;color:${C.text};`, escapeHtml(t.title)),
    cell(`padding:14px 32px 0;font-size:15px;line-height:1.8;color:${C.body};`, escapeHtml(lead)),
    cell('padding:24px 32px 0;', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.well}" style="border-collapse:separate;background-color:${C.well};border:1px solid ${C.edge};border-radius:${R / 2}px;box-shadow:inset 0 2px 8px rgba(0,0,0,.45);">
<tr><td style="padding:16px 20px 15px;border-bottom:1px dashed ${C.edge};"><div style="font-size:12px;color:${C.muted};">${escapeHtml(t.ticket)}</div><div style="margin-top:4px;font-family:Consolas,'SFMono-Regular',monospace;font-size:21px;font-weight:bold;letter-spacing:1px;color:${C.text};white-space:nowrap;">${escapeHtml(ticket)}</div></td></tr>
<tr><td style="padding:9px 20px 11px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${fact(t.topic, topic)}${fact(t.time, when(date, lang))}</table></td></tr></table>`),
    cell(`padding:24px 32px 0;font-size:14px;line-height:1.8;color:${C.body};`, escapeHtml(t.more)),
    cell('padding:20px 32px 30px;', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:14px 0 0;border-top:1px solid ${C.edge};"><div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:${accent.soft};">&#10003;&nbsp; ${escapeHtml(t.safetyTitle)}</div><div style="margin-top:6px;font-size:13px;line-height:1.7;color:${C.muted};">${escapeHtml(t.safety)}</div></td></tr></table>`),
    cell(`padding:18px 32px 22px;border-top:1px solid ${C.edge};font-size:12px;line-height:1.7;color:${C.muted};`, `${escapeHtml(t.auto)} ${escapeHtml(t.ignore)}`),
  ].join('\n');

  const text = [t.title, '', lead, '', `${t.ticket}: ${ticket}`, `${t.topic}: ${topic}`, `${t.time}: ${when(date, lang)}`, '', t.more, '', t.safety,
    '', `${t.auto} ${t.ignore}`, `Edenova Games · ${SITE}`].join('\n');

  return { subject: t.subject(ticket), text, html: layout({ lang, preheader: `${lead} ${ticket}`, accent, badge: `${t.badge} · ${topic}`, rows, footer: brandFooter(date) }) };
}

// 팀이 받는 메일. 방문자가 쓴 글은 모두 이스케이프한다. '■ ' 로 시작하는 줄은 항목 제목이다.
export function inquiryMail({ type, lang, ticket, date, replyTo, subject, body }) {
  const accent = THEME.accents.gold;
  const topic = TOPICS[type].ko;
  const fact = (name, value) => `<tr><td width="96" style="padding:5px 0;font-size:12px;color:${C.muted};">${name}</td><td style="padding:5px 0;font-size:14px;color:${C.text};">${value}</td></tr>`;
  // 항목 사이의 빈 줄은 제목의 위 여백이 대신한다.
  const content = body.replace(/\r\n/g, '\n').replace(/\n+(?=■ )/g, '\n').trimEnd().split('\n').map(line => line.startsWith('■ ')
    ? `<div style="margin:22px 0 6px;font-size:13px;font-weight:bold;color:${accent.soft};">${escapeHtml(line)}</div>`
    : `<div style="min-height:1em;white-space:pre-wrap;word-break:break-word;">${escapeHtml(line) || '&nbsp;'}</div>`).join('');

  const rows = [
    cell(`padding:30px 32px 0;font-size:20px;line-height:1.45;font-weight:bold;color:${C.text};`, escapeHtml(subject)),
    cell('padding:16px 32px 0;', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.edge};border-bottom:1px solid ${C.edge};"><tr><td style="padding:10px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${fact('접수 번호', escapeHtml(ticket))}${fact('보낸 사람', `<a href="mailto:${escapeHtml(replyTo)}" style="color:${accent.soft};">${escapeHtml(replyTo)}</a>`)}${fact('받는 별칭', `${type}@edenovagames.com`)}${fact('페이지 언어', lang === 'ko' ? '한국어' : 'English')}${fact('접수 시각', when(date, 'ko'))}
</table></td></tr></table>`),
    cell(`padding:10px 32px 34px;font-size:15px;line-height:1.75;color:${C.body};`, content),
  ].join('\n');

  const footer = '문의 페이지에서 보낸 메일입니다. 답장하면 방문자에게 갑니다.';
  const text = `${body}\n\n---\n접수 번호: ${ticket}\n보낸 사람: ${replyTo}\n받는 별칭: ${type}@edenovagames.com\n접수 시각: ${when(date, 'ko')}`;

  return { subject: `${subject} (#${ticket})`, text, html: layout({ lang: 'ko', preheader: `${replyTo} · ${ticket}`, accent, badge: `새 문의 · ${topic}`, rows, footer }) };
}
