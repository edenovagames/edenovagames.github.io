// 필요한 만큼만 구현한 SMTP 보내기. 소켓은 { readable, writable } 이면 된다(cloudflare:sockets).
// 메일은 DATA 가 아니라 BDAT(RFC 3030)로 보낸다. 길이를 먼저 알리므로 첨부 파일의 내용을 검사하거나 고치지 않고 흘려보내도
// 그 안의 글자가 메일의 끝이나 SMTP 명령으로 읽히지 않는다.

const encoder = new TextEncoder();
// 첨부 파일을 한 번에 옮기는 크기. 작을수록 CPU 시간이 늘고, 크면 느린 회선에서 메일 서버를 오래 기다리게 한다.
const CHUNK = 1024 * 1024;

export const base64 = text => encoder.encode(text).toBase64();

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

// 줄은 76자 안으로 나누고, 줄 처음의 '.' 은 SMTP 끝 표시와 겹치지 않게 바꾼다.
// 바이트마다 자바스크립트가 도니 길이가 정해진 짧은 글(자동 회신)에만 쓴다.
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
// attachments 는 { name, type, size } 이고, 내용은 76자 안으로 줄을 나눈 base64 로 upload 에서 차례로 온다.
// 돌려주는 것은 차례로 보낼 조각들이다: 글은 바이트로 잇고, 파일이 들어갈 자리에는 그 attachment 를 둔다.
export function buildMessage({ from, fromName, to, replyTo, subject, text, html, encoding = 'quoted-printable', headers = {}, attachments = [], date, id }) {
  // quoted-printable 과 base64 안에서는 나올 수 없는 '=_' 로 경계를 시작한다. 첨부 파일은 검사하지 않으므로 id 는 추측할 수 없어야 한다.
  const boundary = `=_${id}`;
  const part = (type, content) => [`--${boundary}`, `Content-Type: ${type}; charset=UTF-8`, `Content-Transfer-Encoding: ${encoding}`, '',
    encoding === 'base64' ? base64(content.replace(/\r?\n/g, '\r\n')).replace(/.{76}/g, '$&\r\n') : quotedPrintable(content)];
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
    ...attachments.flatMap(file => [
      `--${mixed}`,
      `Content-Type: ${file.type}; name="${encodeHeader(file.name)}"`,
      `Content-Disposition: attachment; filename*=UTF-8''${encodeParameter(file.name)}`,
      'Content-Transfer-Encoding: base64',
      '',
      file,
    ]),
    `--${mixed}--`,
  ];
  const lines = [
    `From: ${fromName} <${from}>`,
    `To: <${to}>`,
    `Reply-To: <${replyTo}>`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${date.toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${id}@edenovagames.com>`,
    ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
    'MIME-Version: 1.0',
    ...content,
  ];
  const pieces = [];
  let head = '';
  for (const line of lines) {
    if (typeof line === 'string') head += line + '\r\n';
    else { pieces.push(encoder.encode(head), line); head = '\r\n'; }
  }
  return [...pieces, encoder.encode(head)];
}

// 뒤에 다른 파일이 더 있는 파일을 정확히 size 바이트만 옮긴다. 모자라면 메일을 끝내지 않고 실패한다.
async function relay(upload, socket, size) {
  const reader = upload.getReader({ mode: 'byob' });
  const writer = socket.writable.getWriter();
  let buffer = new ArrayBuffer(Math.min(size, CHUNK));
  for (let left = size; left > 0;) {
    const length = Math.min(left, CHUNK);
    const { value } = await reader.readAtLeast(length, new Uint8Array(buffer, 0, length));
    if (value?.byteLength !== length) throw new Error('upload ended early');
    await writer.write(value);
    buffer = value.buffer;
    left -= length;
  }
  reader.releaseLock();
  writer.releaseLock();
}

// 마지막 파일은 스트림의 끝까지다. 런타임이 자바스크립트를 거치지 않고 이어 주므로 크기가 커져도 CPU 시간이 늘지 않는다.
// size 와 다르게 오면 FixedLengthStream 이 실패시켜 메일을 끝내지 않는다.
async function pipeRest(upload, socket, size) {
  const exact = new FixedLengthStream(size);
  await Promise.all([upload.pipeTo(exact.writable), exact.readable.pipeTo(socket.writable, { preventClose: true })]);
}

// upload 는 첨부 파일 내용이 차례로 이어져 오는 스트림이다. 첨부 파일이 없으면 쓰지 않는다.
export async function sendMail(socket, { user, password, upload, ...mail }) {
  const reader = socket.readable.getReader();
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
        return match[0];
      }
      const { value, done } = await reader.read();
      if (done) throw new Error('SMTP connection closed');
      buffer += decoder.decode(value, { stream: true });
    }
  }
  async function write(bytes) {
    const writer = socket.writable.getWriter();
    await writer.write(bytes);
    writer.releaseLock();
  }
  async function command(line, code) {
    await write(encoder.encode(line + '\r\n'));
    return expect(code);
  }

  await expect(220);
  // Worker 의 IP 는 edenovagames.com 것이 아니라서 그 이름을 대면 위조처럼 보인다. 메일 앱처럼 주소 꼴로 인사한다.
  const features = await command('EHLO [127.0.0.1]', 250);
  // BDAT 를 모르는 서버는 메일 내용을 명령으로 읽는다. 그런 서버에는 보내지 않는다.
  if (!/^250[- ]CHUNKING\r$/im.test(features)) throw new Error('SMTP server without CHUNKING');
  await command(`AUTH PLAIN ${base64(`\0${user}\0${password}`)}`, 235);
  await command(`MAIL FROM:<${mail.from}>`, 250);
  await command(`RCPT TO:<${mail.to}>`, 250);
  const pieces = buildMessage(mail);
  const size = pieces.reduce((sum, piece) => sum + (piece.byteLength ?? piece.size), 0);
  await write(encoder.encode(`BDAT ${size} LAST\r\n`));
  for (const piece of pieces) {
    if (piece instanceof Uint8Array) await write(piece);
    else await (piece === mail.attachments.at(-1) ? pipeRest : relay)(upload, socket, piece.size);
  }
  await expect(250);
  // 메일은 이미 접수됐다. 인사 실패는 실패로 치지 않는다.
  await command('QUIT', 221).catch(() => {});
}
