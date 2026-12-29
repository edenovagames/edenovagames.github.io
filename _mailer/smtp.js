// 필요한 만큼만 구현한 SMTP 보내기. 소켓은 { readable, writable } 이면 된다(cloudflare:sockets).

const encoder = new TextEncoder();

export function base64(text) {
  let binary = '';
  for (const byte of encoder.encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// 머리글의 한글은 RFC 2047 로 바꾼다. 글자 중간이 잘리지 않게 글자 단위로 나눈다.
export function encodeHeader(text) {
  const words = [];
  let word = '';
  for (const ch of text) {
    if (encoder.encode(word + ch).length > 45) { words.push(word); word = ''; }
    word += ch;
  }
  if (word) words.push(word);
  return words.map(w => `=?UTF-8?B?${base64(w)}?=`).join('\r\n ');
}

// 본문은 quoted-printable 로 보낸다. 줄은 76자 안으로 나누고, 줄 처음의 '.' 은 SMTP 끝 표시와 겹치지 않게 바꾼다.
export function quotedPrintable(text) {
  return text.split(/\r?\n/).map(line => {
    const bytes = encoder.encode(line);
    let out = '', width = 0;
    bytes.forEach((byte, i) => {
      const space = byte === 32 || byte === 9;
      const plain = (byte >= 33 && byte <= 126 && byte !== 61) || (space && i < bytes.length - 1);
      let token = plain ? String.fromCharCode(byte) : '=' + byte.toString(16).toUpperCase().padStart(2, '0');
      if (width + token.length > 75) { out += '=\r\n'; width = 0; }
      if (width === 0 && token === '.') token = '=2E';
      out += token;
      width += token.length;
    });
    return out;
  }).join('\r\n');
}

// 파일 이름의 한글은 RFC 2231 로 바꾼다.
const encodeParameter = text => encodeURIComponent(text).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

// 글만 있는 본문과 HTML 본문을 함께 담는다(multipart/alternative). 첨부 파일이 있으면 multipart/mixed 로 감싼다.
// attachments 는 { name, type, data } 이고 data 는 76자 안으로 줄을 나눈 base64 다.
export function buildMessage({ from, fromName, to, replyTo, subject, text, html, headers = {}, attachments = [], date, id }) {
  // quoted-printable 안에서는 나올 수 없는 '=_' 로 경계를 시작한다.
  const boundary = `=_${id}`;
  const part = (type, content) => [`--${boundary}`, `Content-Type: ${type}; charset=UTF-8`, 'Content-Transfer-Encoding: quoted-printable', '', quotedPrintable(content)];
  const alternative = [
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    ...part('text/plain', text),
    ...part('text/html', html),
    `--${boundary}--`,
  ];
  const mixed = `=_mixed_${id}`;
  const content = !attachments.length ? alternative : [
    `Content-Type: multipart/mixed; boundary="${mixed}"`,
    '',
    `--${mixed}`,
    ...alternative,
    ...attachments.flatMap(({ name, type, data }) => [
      `--${mixed}`,
      `Content-Type: ${type}; name="${encodeHeader(name)}"`,
      `Content-Disposition: attachment; filename*=UTF-8''${encodeParameter(name)}`,
      'Content-Transfer-Encoding: base64',
      '',
      data,
    ]),
    `--${mixed}--`,
  ];
  return [
    `From: ${fromName} <${from}>`,
    `To: <${to}>`,
    `Reply-To: <${replyTo}>`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${date.toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${id}@edenovagames.com>`,
    ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
    'MIME-Version: 1.0',
    ...content,
  ].join('\r\n');
}

export async function sendMail(socket, { user, password, ...mail }) {
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const decoder = new TextDecoder();
  let buffer = '';

  // 여러 줄 응답("250-...")은 "250 " 줄이 올 때까지 읽는다.
  async function expect(code) {
    for (;;) {
      const match = buffer.match(/^(?:\d{3}-.*\r\n)*(\d{3})(?: .*)?\r\n/);
      if (match) {
        buffer = buffer.slice(match[0].length);
        // 응답 본문은 주소를 담을 수 있어 오류에는 번호만 남긴다.
        if (match[1] !== String(code)) throw new Error(`SMTP ${match[1]} (expected ${code})`);
        return;
      }
      const { value, done } = await reader.read();
      if (done) throw new Error('SMTP connection closed');
      buffer += decoder.decode(value, { stream: true });
    }
  }
  async function command(line, code) {
    await writer.write(encoder.encode(line + '\r\n'));
    await expect(code);
  }

  await expect(220);
  // Worker 의 IP 는 edenovagames.com 것이 아니라서 그 이름을 대면 위조처럼 보인다. 메일 앱처럼 주소 꼴로 인사한다.
  await command('EHLO [127.0.0.1]', 250);
  await command(`AUTH PLAIN ${base64(`\0${user}\0${password}`)}`, 235);
  await command(`MAIL FROM:<${mail.from}>`, 250);
  await command(`RCPT TO:<${mail.to}>`, 250);
  await command('DATA', 354);
  await command(buildMessage(mail) + '\r\n.', 250);
  // 메일은 이미 접수됐다. 인사 실패는 실패로 치지 않는다.
  await command('QUIT', 221).catch(() => {});
}
