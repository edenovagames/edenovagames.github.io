// 문의 페이지: 종류를 고르면 받는 주소와 템플릿이 채워지고, 방문자의 메일 앱이나 웹메일 쓰기 화면으로 넘긴다.
// 서버가 없어 이 페이지는 아무것도 저장하거나 전송하지 않는다. 영어·한국어 페이지가 함께 쓴다(<html lang>).
(function () {
  var DOMAIN = '@edenovagames.com';
  // 주소가 이보다 길면 브라우저나 메일 서비스가 열지 못한다. 한글 한 글자는 주소에서 9자가 된다.
  // mailto: 의 2000자 남짓한 제한은 Windows 것이라 휴대폰 등에서는 넉넉히 넘긴다.
  var MAX_MAILTO = /Windows/.test(navigator.userAgent) ? 1900 : 30000;
  var MAX_WEB = 7000;

  var UI = {
    en: {
      greeting: 'Hello Edenova Games team,',
      copied: 'Copied. Paste it into any mail service and send.',
      addressCopied: 'Address copied.',
      copyFailed: 'Copying is blocked in this browser. Select the text and copy it yourself.',
      openedApp: 'Press Send in your mail app. If nothing opened, use Gmail, Outlook or Copy all.',
      openedWeb: 'Press Send in the new tab.',
      tooLong: 'Your message is too long to carry over, so it was copied. Paste it into the message body, then send.',
      pasteHere: '(Paste your message here)',
      to: 'To: ',
      subject: 'Subject: '
    },
    ko: {
      greeting: '안녕하세요, Edenova Games 팀.',
      copied: '복사했습니다. 쓰시는 메일에 붙여넣어 보내 주세요.',
      addressCopied: '주소를 복사했습니다.',
      copyFailed: '이 브라우저에서는 복사가 막혀 있습니다. 내용을 직접 선택해 복사해 주세요.',
      openedApp: '메일 앱에서 보내기를 눌러 주세요. 아무것도 열리지 않으면 Gmail·Outlook 버튼이나 전체 복사를 이용해 주세요.',
      openedWeb: '새 탭에서 보내기를 눌러 주세요.',
      tooLong: '내용이 길어 본문을 클립보드에 복사했습니다. 열린 메일의 본문에 붙여넣은 뒤 보내 주세요.',
      pasteHere: '(여기에 붙여넣어 주세요)',
      to: '받는 사람: ',
      subject: '제목: '
    }
  };

  // 템플릿 한 칸: ■ 제목 아래에 적는다.
  function blocks() {
    return Array.prototype.map.call(arguments, function (label) { return '■ ' + label + '\n'; }).join('\n\n');
  }

  var TYPES = {
    support: {
      mailbox: 'support',
      en: { hint: 'Please do not include passwords, tokens, keys or private conversation contents. Attach screenshots in your mail window.' },
      ko: { hint: '비밀번호, 토큰, 키, 대화 내용은 적지 마세요. 화면 사진은 열리는 메일 창에서 첨부할 수 있습니다.' },
      topics: {
        tech: {
          en: { label: 'Technical support', body: blocks('Product and version', 'Operating system', 'The problem', 'What you have tried') },
          ko: { label: '기술 지원', body: blocks('제품과 버전', '사용 환경(운영체제 등)', '겪고 있는 문제', '시도해 본 방법') }
        },
        bug: {
          en: { label: 'Bug report', body: blocks('Product and version', 'Operating system', 'What happened', 'Steps to reproduce', 'What you expected') },
          ko: { label: '버그 제보', body: blocks('제품과 버전', '사용 환경(운영체제 등)', '일어난 일', '다시 나타나게 하는 순서', '기대한 동작') }
        },
        howto: {
          en: { label: 'How to use', body: blocks('Product', 'What you want to do', 'Where you got stuck') },
          ko: { label: '사용법', body: blocks('제품', '하고 싶은 작업', '막힌 부분') }
        },
        feature: {
          en: { label: 'Feature request', body: blocks('Product', 'The feature you would like', 'When you would use it') },
          ko: { label: '기능 문의', body: blocks('제품', '원하는 기능', '필요한 상황') }
        }
      }
    },
    contact: {
      mailbox: 'contact',
      en: { hint: 'Not sure where it belongs? Send it here and we will pass it to the right person.' },
      ko: { hint: '어디로 보낼지 애매하면 여기로 보내 주세요. 담당자에게 전달합니다.' },
      topics: {
        general: {
          en: { label: 'General', body: blocks('Your question') },
          ko: { label: '일반 문의', body: blocks('문의 내용') }
        },
        company: {
          en: { label: 'About the company', body: blocks('Name and organization', 'Your question') },
          ko: { label: '기업 관련', body: blocks('이름과 소속', '문의 내용') }
        },
        other: {
          en: { label: 'Something else', body: blocks('What it is about', 'Details') },
          ko: { label: '기타', body: blocks('어떤 일인가요', '자세한 내용') }
        }
      }
    },
    business: {
      mailbox: 'business',
      en: { hint: 'Links to decks or references help. Attach files in your mail window.' },
      ko: { hint: '소개 자료나 참고 링크가 있으면 함께 적어 주세요. 파일은 열리는 메일 창에서 첨부할 수 있습니다.' },
      topics: {
        proposal: {
          en: { label: 'Business proposal', body: blocks('Company and contact person', 'Proposal', 'Timeline', 'References') },
          ko: { label: '사업 제안', body: blocks('회사명과 담당자', '제안 내용', '희망 일정', '참고 자료') }
        },
        partnership: {
          en: { label: 'Partnership', body: blocks('Company and contact person', 'Kind of partnership', 'What each side brings', 'Timeline') },
          ko: { label: '제휴', body: blocks('회사명과 담당자', '제휴 형태', '서로 기대하는 것', '희망 일정') }
        },
        collab: {
          en: { label: 'Collaboration', body: blocks('Your name or team', 'What you would like to make together', 'Timeline', 'Previous work') },
          ko: { label: '협업', body: blocks('이름 또는 팀', '함께 하고 싶은 작업', '희망 일정', '이전 작업물') }
        },
        platform: {
          en: { label: 'Platform operator', body: blocks('Platform and your role', 'Product concerned', 'Reference or case number', 'Request and deadline') },
          ko: { label: '플랫폼 운영사', body: blocks('플랫폼과 담당 업무', '해당 제품', '참조 번호(사례 번호)', '요청 사항과 기한') }
        }
      }
    },
    billing: {
      mailbox: 'billing',
      en: { hint: 'Never send a full card number or your card security code.' },
      ko: { hint: '카드 번호 전체나 보안 코드(CVC)는 절대 적지 마세요.' },
      topics: {
        payment: {
          en: { label: 'Payment', body: blocks('Product', 'Store where you bought it', 'Order number', 'Purchase date', 'The problem') },
          ko: { label: '결제', body: blocks('제품', '구입한 곳(스토어)', '주문 번호', '결제일', '겪고 있는 문제') }
        },
        refund: {
          en: { label: 'Refund', body: blocks('Product', 'Store where you bought it', 'Order number', 'Purchase date', 'Reason for the refund') },
          ko: { label: '환불', body: blocks('제품', '구입한 곳(스토어)', '주문 번호', '결제일', '환불 사유') }
        },
        subscription: {
          en: { label: 'Subscription', body: blocks('Product', 'Store or payment service', 'Order or subscription number', 'Your request') },
          ko: { label: '구독', body: blocks('제품', '스토어 또는 결제 서비스', '주문 번호 또는 구독 번호', '요청 사항') }
        },
        invoice: {
          en: { label: 'Invoice', body: blocks('Name or company', 'Order number', 'Billing date and amount', 'Your request') },
          ko: { label: '청구', body: blocks('이름 또는 회사명', '주문 번호', '청구일과 금액', '요청 사항') }
        }
      }
    },
    security: {
      mailbox: 'security',
      en: { hint: 'Please report privately and hold off publishing until we reply. Do not include other people’s data or real passwords.' },
      ko: { hint: '답변을 받기 전에는 공개하지 말아 주세요. 다른 사람의 정보나 실제 비밀번호는 적지 마세요.' },
      topics: {
        vulnerability: {
          en: { label: 'Vulnerability', body: blocks('Product or address affected', 'What the vulnerability is', 'Steps to reproduce', 'Possible impact') },
          ko: { label: '취약점 제보', body: blocks('해당 제품 또는 주소', '취약점 설명', '재현 순서', '예상되는 영향') }
        },
        account: {
          en: { label: 'Compromised account', body: blocks('Product', 'What happened and when', 'What you would like us to do') },
          ko: { label: '계정 도용', body: blocks('제품', '일어난 일과 시점', '원하시는 조치') }
        },
        other: {
          en: { label: 'Other security matter', body: blocks('What it is about', 'Details') },
          ko: { label: '기타 보안', body: blocks('어떤 일인가요', '자세한 내용') }
        }
      }
    },
    privacy: {
      mailbox: 'privacy',
      en: { hint: 'Do not send ID numbers, copies of ID documents or passwords.' },
      ko: { hint: '주민등록번호, 신분증 사본, 비밀번호는 보내지 마세요.' },
      topics: {
        access: {
          en: { label: 'Access or correction', body: blocks('Product', 'Account or identifier you used', 'What you want to see or correct') },
          ko: { label: '열람·정정', body: blocks('제품', '사용하신 계정 또는 식별 정보', '확인하거나 고칠 내용') }
        },
        deletion: {
          en: { label: 'Deletion', body: blocks('Product', 'Account or identifier you used', 'What you want deleted') },
          ko: { label: '삭제', body: blocks('제품', '사용하신 계정 또는 식별 정보', '삭제를 원하는 정보') }
        },
        question: {
          en: { label: 'Privacy question', body: blocks('Product', 'Your question') },
          ko: { label: '처리 문의', body: blocks('제품', '문의 내용') }
        }
      }
    }
  };

  var lang = document.documentElement.lang === 'ko' ? 'ko' : 'en';
  var ui = UI[lang];
  var form = document.getElementById('contact-form');
  var typeSelect = document.getElementById('type');
  var topicBox = document.getElementById('topics');
  var address = document.getElementById('address');
  var hint = document.getElementById('hint');
  var subject = document.getElementById('subject');
  var body = document.getElementById('body');
  var reset = document.getElementById('reset');
  var status = document.getElementById('status');
  var langLink = document.querySelector('.site-header nav a[hreflang]');
  var langHref = langLink.getAttribute('href');

  var typeId, topicId;
  // 마지막으로 채워 넣은 템플릿. 방문자가 고친 적이 있는지 가린다.
  var filled = { subject: '', body: '' };

  function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }

  function template() {
    var topic = TYPES[typeId].topics[topicId][lang];
    return { subject: '[' + topic.label + '] ', body: ui.greeting + '\n\n' + topic.body };
  }

  function grow() {
    body.style.height = 'auto';
    body.style.height = (body.scrollHeight + 2) + 'px';
  }

  // 고친 글은 덮어쓰지 않는다. 바꾸고 싶으면 '새 양식으로' 버튼을 누른다.
  function fill(force) {
    var next = template();
    var keepSubject = !force && subject.value !== filled.subject;
    var keepBody = !force && body.value !== filled.body;
    if (!keepSubject) subject.value = next.subject;
    if (!keepBody) body.value = next.body;
    filled = next;
    reset.hidden = !(keepBody && body.value !== next.body);
    grow();
  }

  function select(type, topic) {
    typeId = own(TYPES, type) ? type : 'contact';
    var topics = TYPES[typeId].topics;
    topicId = own(topics, topic) ? topic : Object.keys(topics)[0];

    typeSelect.value = typeId;
    topicBox.textContent = '';
    Object.keys(topics).forEach(function (id) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      var text = document.createElement('span');
      input.type = 'radio';
      input.name = 'topic';
      input.value = id;
      input.checked = id === topicId;
      text.textContent = topics[id][lang].label;
      label.appendChild(input);
      label.appendChild(text);
      topicBox.appendChild(label);
    });
    address.textContent = TYPES[typeId].mailbox + DOMAIN;
    hint.textContent = TYPES[typeId][lang].hint;
    status.textContent = '';
    fill(false);
  }

  // 고른 종류를 주소에 남겨 새로고침이나 언어 전환에도 유지한다(?type=billing 처럼 바로 링크할 수 있다).
  function remember() {
    var query = '?type=' + typeId + '&topic=' + topicId;
    history.replaceState(history.state, '', location.pathname + query + location.hash);
    langLink.setAttribute('href', langHref + '&type=' + typeId + '&topic=' + topicId);
  }

  function copy(text) {
    var focused = document.activeElement;
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(area);
    area.select();
    var done = false;
    try { done = document.execCommand('copy'); } catch (e) {}
    area.remove();
    if (focused) focused.focus({ preventScroll: true });
    return done;
  }

  function composeUrl(via, to, title, text) {
    var s = encodeURIComponent(title);
    var b = encodeURIComponent(text.replace(/\r?\n/g, '\r\n'));
    if (via === 'gmail') return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + to + '&su=' + s + '&body=' + b;
    if (via === 'outlook') return 'https://outlook.live.com/mail/0/deeplink/compose?to=' + to + '&subject=' + s + '&body=' + b;
    return 'mailto:' + to + '?subject=' + s + '&body=' + b;
  }

  function send(via) {
    var to = address.textContent;
    var title = subject.value.trim();
    var url = composeUrl(via, to, title, body.value);
    var long = url.length > (via === 'app' ? MAX_MAILTO : MAX_WEB);
    if (long) {
      if (!copy(body.value)) { status.textContent = ui.copyFailed; return; }
      url = composeUrl(via, to, title, ui.pasteHere);
    }
    status.textContent = long ? ui.tooLong : (via === 'app' ? ui.openedApp : ui.openedWeb);
    if (via === 'app') location.href = url;
    else window.open(url, '_blank', 'noopener,noreferrer');
  }

  typeSelect.addEventListener('change', function () { select(typeSelect.value); remember(); });
  topicBox.addEventListener('change', function (event) {
    topicId = event.target.value;
    status.textContent = '';
    fill(false);
    remember();
  });
  reset.addEventListener('click', function () { fill(true); body.focus(); });
  body.addEventListener('input', grow);
  window.addEventListener('resize', grow);
  if (document.fonts) document.fonts.ready.then(grow);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    send('app');
  });
  form.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); send('app'); }
    // 제목 칸의 Enter 로 메일 앱이 열리지 않게 하고 본문으로 넘어간다.
    else if (event.key === 'Enter' && event.target === subject && !event.isComposing) { event.preventDefault(); body.focus(); }
  });
  document.getElementById('send-gmail').addEventListener('click', function () { send('gmail'); });
  document.getElementById('send-outlook').addEventListener('click', function () { send('outlook'); });
  document.getElementById('copy-all').addEventListener('click', function () {
    var text = ui.to + address.textContent + '\n' + ui.subject + subject.value.trim() + '\n\n' + body.value;
    status.textContent = copy(text) ? ui.copied : ui.copyFailed;
  });
  document.getElementById('copy-address').addEventListener('click', function () {
    status.textContent = copy(address.textContent) ? ui.addressCopied : ui.copyFailed;
  });

  form.hidden = false;
  var params = new URLSearchParams(location.search);
  // 뒤로 가기 등으로 브라우저가 되살린 입력값은 지우고 주소의 선택에서 다시 채운다.
  subject.value = body.value = '';
  select(params.get('type'), params.get('topic'));
  if (params.has('type')) remember();
})();
