// 메일 템플릿 미리보기를 previews/ 에 만든다: node preview.mjs
// index.html 하나를 열면 모든 조합(종류 · 언어 · 편지/자동 회신/문의 메일)을 골라 볼 수 있다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { autoReply, inquiryMail, letter, ticketId, TOPICS, escapeHtml } from './templates.js';

const out = new URL('./previews/', import.meta.url);
mkdirSync(out, { recursive: true });

const date = new Date('2026-12-28T06:00:00Z');
const ticket = ticketId(date, [5, 17, 2, 29]);
const sample = {
  ko: { subject: '[버그 제보] 창을 다시 열면 배치가 초기화됩니다', body: '안녕하세요, Edenova Games 팀.\n\n■ 제품과 버전\nToolDeck 1.2\n\n■ 일어난 일\n에디터를 다시 열면 배치가 처음으로 돌아갑니다.\n\n■ 기대한 동작\n마지막 배치가 유지되어야 합니다.' },
  en: { subject: '[Bug report] Layout resets after reopening', body: 'Hello Edenova Games team,\n\n■ Product and version\nToolDeck 1.2\n\n■ What happened\nThe layout goes back to default when I reopen the editor.\n\n■ What you expected\nThe last layout should stay.' },
};

const letters = {
  ko: { subject: '문의하신 배치 초기화 문제를 확인했습니다', body: '안녕하세요.\n\n알려 주신 내용을 확인했습니다. 에디터를 다시 열면 배치가 처음으로 돌아가는 문제였고, 다음 업데이트에서 고쳐 드리겠습니다.\n\n불편을 드려 죄송합니다. 더 궁금한 점이 있으면 이 메일에 답장해 주세요.', name: 'Edenova Games 지원팀', role: '기술 지원', email: 'support@edenovagames.com' },
  en: { subject: 'About the layout reset you reported', body: 'Hello,\n\nWe looked into your report. The layout was going back to default after reopening the editor, and the next update will fix it.\n\nSorry for the trouble. Just reply to this email if you have any questions.', name: 'Edenova Games Support', role: 'Technical support', email: 'support@edenovagames.com' },
};

const list = [];
for (const lang of ['ko', 'en']) {
  const sent = letter({ lang, date, ...letters[lang] });
  writeFileSync(new URL(`letter.${lang}.html`, out), sent.html);
  for (const type of Object.keys(TOPICS)) {
    list.push({ file: `letter.${lang}.html`, kind: 'letter', type, lang, subject: sent.subject });
    const reply = autoReply({ type, topic: 'proposal', lang, ticket, date });
    const inquiry = inquiryMail({ type, lang, ticket, date, replyTo: 'visitor@example.com', ...sample[lang] });
    for (const [kind, mail] of [['auto-reply', reply], ['inquiry', inquiry]]) {
      const file = `${kind}.${type}.${lang}.html`;
      writeFileSync(new URL(file, out), mail.html);
      list.push({ file, kind, type, lang, subject: mail.subject });
    }
  }
}
writeFileSync(new URL('manifest.json', out), JSON.stringify(list, null, 2) + '\n');

const options = entries => entries.map(([value, name]) => `<option value="${value}">${escapeHtml(name)}</option>`).join('');
writeFileSync(new URL('index.html', out), `<!doctype html>
<meta charset="utf-8">
<title>메일 템플릿 미리보기</title>
<style>body{margin:0;background:#111214;color:#f3f0e8;font:14px 'DM Sans','Malgun Gothic',sans-serif;display:flex;flex-direction:column;height:100vh}
header{display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:12px 16px;border-bottom:1px solid #2b2d31}
select{background:#17191c;color:inherit;border:1px solid #3a3c41;padding:8px 10px;font:inherit}
#subject{color:#f5d38a}iframe{flex:1;border:0;width:100%}</style>
<header>
<select id="kind">${options([['letter', '편지(직접 보내는 메일)'], ['auto-reply', '자동 회신(방문자가 받는 메일)'], ['inquiry', '문의 메일(팀이 받는 메일)']])}</select>
<select id="type">${options(Object.entries(TOPICS).map(([k, v]) => [k, v.ko]))}</select>
<select id="lang">${options([['ko', '한국어'], ['en', 'English']])}</select>
<span id="subject"></span>
</header>
<iframe id="frame" title="미리보기"></iframe>
<script>
const list = ${JSON.stringify(list).replace(/</g, '\\u003c')};
const show = () => {
  const m = list.find(x => x.kind === kind.value && x.type === type.value && x.lang === lang.value);
  frame.src = m.file; subject.textContent = '제목: ' + m.subject;
};
for (const s of [kind, type, lang]) s.onchange = show;
show();
</script>
`);
console.log(`${new Set(list.map(m => m.file)).size} previews written`);
