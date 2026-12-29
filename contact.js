// 문의 작성 페이지(compose): 주소의 ?type= 에 따라 별칭 주소와 양식이 정해지고, 방문자의 메일 앱이나 웹메일 쓰기 화면으로 넘긴다.
// 양식의 머리말과 항목 이름은 고칠 수 없는 글자이고, 방문자는 항목 아래 칸에만 적는다.
// '문의 보내기' 한 번으로 Worker(_mailer/)가 첨부 파일과 함께 보낸다. SEND 를 비우면 방문자의 메일 쓰기 화면을 여는 방식으로 돌아간다.
// 적던 글은 그 탭의 sessionStorage 에 남긴다.
// 주제는 contact 페이지에서 고른다. 영어·한국어 페이지가 함께 쓴다(<html lang>).
(function () {
  var DOMAIN = '@edenovagames.com';
  // 배포한 Worker 주소와 Turnstile 위젯의 사이트 키(공개 값). 둘 다 채워야 원클릭 전송이 켜진다.
  var SEND = { url: 'https://edenova-mailer.aged-night-3147.workers.dev/', siteKey: '0x4AAAAAAHFIgzT2MMCJMCNK' };
  // 주소가 이보다 길면 브라우저나 메일 서비스가 열지 못한다. 한글 한 글자는 주소에서 9자가 된다.
  // mailto: 의 2000자 남짓한 제한은 Windows 것이라 휴대폰 등에서는 넉넉히 넘긴다.
  var MAX_MAILTO = /Windows/.test(navigator.userAgent) ? 1900 : 30000;
  var MAX_WEB = 7000;
  // 첨부할 수 있는 형식과 한도. 화면의 안내와 고르는 창의 거르기도 이 값에서 나온다. Worker(_mailer/worker.js)도 같은 값으로 다시 확인한다.
  var FORMATS = {
    image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'heic', 'heif'],
    document: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'hwp', 'hwpx', 'odt', 'ods', 'odp', 'rtf', 'txt', 'md', 'csv', 'log']
  };
  var EXTENSIONS = FORMATS.image.concat(FORMATS.document);
  var FILE_NAME = new RegExp('\\.(' + EXTENSIONS.join('|') + ')$', 'i');
  var MAX_FILES = 5;
  // @ 뒤에 이 이름이 들어간 주소는 답장받을 주소로 받지 않는다(TLD·하위 도메인·대소문자 무관). Worker 도 같은 규칙으로 막는다.
  var OWN_DOMAIN = /@.*edenovagames/i;
  // @ 앞이 이 이름인 주소도 도메인과 상관없이 받지 않는다. 점을 넣거나 + 를 붙인 표기도 같은 이름으로 본다(Gmail 등에서 같은 메일함이다).
  var OWN_NAME = new RegExp('^\\.*' + 'edenovagames'.split('').join('\\.*') + '\\.*(\\+[^@]*)?@', 'i');
  var MAX_FILE_MB = 30;
  var MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;
  // 미리보기를 시도하는 형식. 브라우저가 그리지 못하면(Safari 밖의 HEIC, 깨진 파일) 확장자 표시를 그대로 둔다.
  var IMAGE_NAME = new RegExp('\\.(' + FORMATS.image.join('|') + ')$', 'i');

  var UI = {
    en: {
      greeting: 'Hello Edenova Games team,',
      copied: 'Copied. Paste it into any mail service and send.',
      copyFailed: 'Copying is blocked in this browser. Please write to this address yourself: ',
      kept: 'What you wrote under other topics is kept. Switch back to see it.',
      openedApp: 'Press Send in your mail app. If nothing opened, use Gmail, Outlook or Copy all.',
      openedWeb: 'Press Send in the new tab.',
      tooLong: 'Your message is too long to carry over, so it was copied. Paste it into the message body, then send.',
      pasteHere: '(Paste your message here)',
      to: 'To: ',
      subject: 'Subject: ',
      send: 'Send',
      sending: 'Sending…',
      doneTitle: 'Your message was sent.',
      replyAt: 'Reply address',
      ticket: 'Reference',
      again: 'Write another message',
      home: 'Back to home',
      needReply: 'Enter the email address we should reply to.',
      ownReply: 'This email domain is not allowed. Please enter a different email address.',
      ownAddress: 'This email address is not allowed. Please enter a different one.',
      needText: 'Write your message first.',
      count: '{used} / {max}',
      countOver: '{used} / {max} · {over} over',
      tooMany: 'The limit is {max} characters. Shorten this by {over}.',
      attachLong: ' Longer material can be attached as a file.',
      needCheck: 'Complete the spam check above, then press Send again.',
      checking: 'Still running the spam check. Press Send again in a moment.',
      sendFailed: 'Could not send. Press Copy all and email it yourself.',
      removeFile: 'Remove',
      viewFile: 'View larger',
      closeView: 'Close',
      fileRule: 'Up to {count} files · {size} MB in total',
      formats: { image: 'Images', document: 'Documents' },
      fileDrop: 'Drop to attach · {size} MB in total',
      fileUsage: '{count} of {maxCount} files',
      fileType: 'Not added. This format is not supported: ',
      fileCount: 'Not added. You can attach up to {count} files: ',
      fileTotal: 'Not added. The total cannot exceed {size} MB: ',
      fileEmpty: 'Not added. The file is empty: ',
      fileMore: ' and {more} more',
      fileRead: 'Could not read a file. Remove it and add it again.'
    },
    ko: {
      greeting: '안녕하세요, Edenova Games 팀.',
      copied: '복사했습니다. 쓰시는 메일에 붙여넣어 보내 주세요.',
      copyFailed: '이 브라우저에서는 복사가 막혀 있습니다. 이 주소로 직접 보내 주세요: ',
      kept: '다른 유형에 적은 내용은 남아 있습니다. 돌아가면 다시 보입니다.',
      openedApp: '메일 앱에서 보내기를 눌러 주세요. 아무것도 열리지 않으면 Gmail·Outlook 버튼이나 전체 복사를 이용해 주세요.',
      openedWeb: '새 탭에서 보내기를 눌러 주세요.',
      tooLong: '내용이 길어 본문을 클립보드에 복사했습니다. 열린 메일의 본문에 붙여넣은 뒤 보내 주세요.',
      pasteHere: '(여기에 붙여넣어 주세요)',
      to: '받는 사람: ',
      subject: '제목: ',
      send: '문의 보내기',
      sending: '보내는 중…',
      doneTitle: '문의를 보냈습니다.',
      replyAt: '답장받을 주소',
      ticket: '접수 번호',
      again: '새 문의 작성',
      home: '홈으로',
      needReply: '답장받으실 이메일 주소를 적어 주세요.',
      ownReply: '허용되지 않는 도메인입니다. 다른 이메일 주소를 적어 주세요.',
      ownAddress: '허용되지 않는 이메일 주소입니다. 다른 이메일 주소를 적어 주세요.',
      needText: '내용을 적어 주세요.',
      count: '{used} / {max}자',
      countOver: '{used} / {max}자 · {over}자 초과',
      tooMany: '{max}자까지 보낼 수 있습니다. {over}자를 줄여 주세요.',
      attachLong: ' 긴 내용은 파일로 첨부해 주세요.',
      needCheck: '위의 스팸 확인을 마친 뒤 다시 눌러 주세요.',
      checking: '스팸 확인 중입니다. 잠시 후 다시 눌러 주세요.',
      sendFailed: '보내지 못했습니다. 전체 복사를 눌러 메일로 직접 보내 주세요.',
      removeFile: '삭제',
      viewFile: '크게 보기',
      closeView: '닫기',
      fileRule: '최대 {count}개 · 합계 {size}MB까지',
      formats: { image: '이미지', document: '문서' },
      fileDrop: '놓으면 첨부됩니다 · 합계 {size}MB까지',
      fileUsage: '{count} / {maxCount}개',
      fileType: '지원하지 않는 형식이라 추가하지 않았습니다: ',
      fileCount: '{count}개까지만 첨부할 수 있어 추가하지 않았습니다: ',
      fileTotal: '합계 {size}MB를 넘어 추가하지 않았습니다: ',
      fileEmpty: '내용이 없는 파일이라 추가하지 않았습니다: ',
      fileMore: ' 외 {more}개',
      fileRead: '파일을 읽지 못했습니다. 삭제한 뒤 다시 추가해 주세요.'
    }
  };

  // 빈칸에 흐리게 보이는 도움말. 항목 이름으로 찾는다.
  var HINTS = {
    en: {
      'Product and version': 'e.g. Ezer 1.0',
      'Operating system': 'e.g. Windows 11',
      'The problem': 'What is happening, and since when',
      'What you have tried': 'e.g. restarting, reinstalling',
      'What happened': 'What you saw, including any error message',
      'Steps to reproduce': 'e.g. 1. Launch  2. Open settings',
      'What you expected': 'What should have happened',
      'Product': 'e.g. Ezer, ToolDeck',
      'What you want to do': 'The result you want',
      'Where you got stuck': 'Which screen or step',
      'The feature you would like': 'How it should work',
      'When you would use it': 'When and why you need it',
      'Your question': 'What you would like to know',
      'Name and organization': 'e.g. Alex Kim, Example Co.',
      'What it is about': 'In one line',
      'Details': 'Background and what you need from us',
      'Company and contact person': 'e.g. Example Co., Alex Kim',
      'Proposal': 'The goal and key points',
      'Timeline': 'Start date and duration',
      'References': 'Links to a deck or website',
      'Kind of partnership': 'e.g. co-marketing, distribution',
      'What each side brings': 'What you offer and what you hope for',
      'Your name or team': 'e.g. Alex Kim, Example Studio',
      'What you would like to make together': 'The idea, and the part you would handle',
      'Previous work': 'Portfolio links',
      'Platform and your role': 'e.g. store review team',
      'Product concerned': 'e.g. Ezer, ToolDeck',
      'Reference or case number': 'The number your platform assigned',
      'Request and deadline': 'Action needed and due date',
      'Store where you bought it': 'e.g. Steam, Google Play',
      'Order number': 'The number on your receipt',
      'Purchase date': 'e.g. 2026-12-01',
      'Reason for the refund': 'Why you want a refund',
      'Store or payment service': 'e.g. Google Play, PayPal',
      'Order or subscription number': 'The number on your receipt',
      'Your request': 'What you would like us to do',
      'Name or company': 'Who made the purchase',
      'Billing date and amount': 'e.g. 2026-12-01, US$10',
      'Product or address affected': 'Product name or URL',
      'What the vulnerability is': 'What is wrong',
      'Possible impact': 'Who could be affected, and how',
      'What happened and when': 'The events and their dates',
      'What you would like us to do': 'e.g. lock or recover the account',
      'Account or identifier you used': 'e.g. the email you signed up with',
      'What you want to see or correct': 'Which data and what to do with it',
      'What you want deleted': 'e.g. account data, usage history'
    },
    ko: {
      '제품과 버전': '예: Ezer 1.0',
      '사용 환경(운영체제 등)': '예: Windows 11',
      '겪고 있는 문제': '언제부터, 어떤 증상인지',
      '시도해 본 방법': '예: 다시 실행, 재설치',
      '일어난 일': '화면에 보인 현상이나 오류 문구',
      '다시 나타나게 하는 순서': '예: 1. 실행  2. 설정 열기',
      '기대한 동작': '원래 어떻게 되어야 했는지',
      '제품': '예: Ezer, ToolDeck',
      '하고 싶은 작업': '얻고 싶은 결과',
      '막힌 부분': '어느 화면, 어느 단계인지',
      '원하는 기능': '어떻게 동작하면 좋을지',
      '필요한 상황': '언제, 왜 필요한지',
      '문의 내용': '궁금한 점',
      '이름과 소속': '예: 홍길동, ○○회사',
      '어떤 일인가요': '한 줄로 간단히',
      '자세한 내용': '배경과 원하시는 답변',
      '회사명과 담당자': '예: ○○회사, 홍길동',
      '제안 내용': '목적과 주요 내용',
      '희망 일정': '시작 시점과 기간',
      '참고 자료': '소개 자료나 웹사이트 링크',
      '제휴 형태': '예: 공동 마케팅, 유통',
      '서로 기대하는 것': '제공하는 것과 원하는 것',
      '이름 또는 팀': '예: 홍길동, ○○팀',
      '함께 하고 싶은 작업': '만들고 싶은 것과 본인이 맡을 부분',
      '이전 작업물': '포트폴리오 링크',
      '플랫폼과 담당 업무': '예: ○○스토어 심사팀',
      '해당 제품': '예: Ezer, ToolDeck',
      '참조 번호(사례 번호)': '플랫폼에서 부여한 번호',
      '요청 사항과 기한': '필요한 조치와 마감일',
      '구입한 곳(스토어)': '예: Steam, Google Play',
      '주문 번호': '영수증에 적힌 번호',
      '결제일': '예: 2026-12-01',
      '환불 사유': '환불을 원하시는 이유',
      '스토어 또는 결제 서비스': '예: Google Play, PayPal',
      '주문 번호 또는 구독 번호': '영수증에 적힌 번호',
      '요청 사항': '원하시는 처리',
      '이름 또는 회사명': '결제한 사람이나 회사',
      '청구일과 금액': '예: 2026-12-01, 10,000원',
      '해당 제품 또는 주소': '제품 이름이나 웹 주소(URL)',
      '취약점 설명': '어떤 문제가 있는지',
      '재현 순서': '확인할 수 있는 단계',
      '예상되는 영향': '누가, 어떤 피해를 볼 수 있는지',
      '일어난 일과 시점': '언제, 어떤 일이 있었는지',
      '원하시는 조치': '예: 계정 잠금, 복구',
      '사용하신 계정 또는 식별 정보': '예: 가입한 이메일 주소',
      '확인하거나 고칠 내용': '대상 정보와 원하시는 처리',
      '삭제를 원하는 정보': '예: 계정 정보, 이용 기록'
    }
  };

  // 항목마다 보낼 수 있는 글자 수. 이름·번호는 짧게, 설명을 적는 칸은 길게 둔다.
  // 넘겨 적은 것은 자르지 않고(붙여넣은 글의 뒷부분이 말없이 사라지지 않게) 보낼 때 막는다.
  // 한 주제의 합은 Worker 의 본문 한도(20000)보다 작아야 한다.
  var LIMIT_GROUPS = {
    100: ['Product and version', 'Product', 'Your name or team', 'Name or company', 'Store where you bought it', 'Store or payment service',
      'Order number', 'Order or subscription number', 'Purchase date', 'Reference or case number', 'Product concerned',
      '제품과 버전', '제품', '이름 또는 팀', '이름 또는 회사명', '구입한 곳(스토어)', '스토어 또는 결제 서비스',
      '주문 번호', '주문 번호 또는 구독 번호', '결제일', '참조 번호(사례 번호)', '해당 제품'],
    200: ['Operating system', 'Name and organization', 'Company and contact person', 'Platform and your role', 'Billing date and amount',
      'Kind of partnership', 'What it is about', 'Timeline', 'Account or identifier you used',
      '사용 환경(운영체제 등)', '이름과 소속', '회사명과 담당자', '플랫폼과 담당 업무', '청구일과 금액',
      '제휴 형태', '어떤 일인가요', '희망 일정', '사용하신 계정 또는 식별 정보'],
    500: ['Product or address affected', '해당 제품 또는 주소'],
    1000: ['References', 'Previous work', 'What you want to do', 'Where you got stuck', 'What you expected', 'When you would use it',
      'Reason for the refund', 'Your request', 'What you would like us to do', 'Possible impact', 'What you want to see or correct', 'What you want deleted',
      '참고 자료', '이전 작업물', '하고 싶은 작업', '막힌 부분', '기대한 동작', '필요한 상황',
      '환불 사유', '요청 사항', '원하시는 조치', '예상되는 영향', '확인하거나 고칠 내용', '삭제를 원하는 정보'],
    2000: ['The problem', 'What you have tried', 'What happened', 'The feature you would like', 'What each side brings',
      'What you would like to make together', 'What happened and when', 'Request and deadline',
      '겪고 있는 문제', '시도해 본 방법', '일어난 일', '원하는 기능', '서로 기대하는 것',
      '함께 하고 싶은 작업', '일어난 일과 시점', '요청 사항과 기한'],
    3000: ['Your question', 'Details', 'Proposal', 'What the vulnerability is', 'Steps to reproduce',
      '문의 내용', '자세한 내용', '제안 내용', '취약점 설명', '다시 나타나게 하는 순서', '재현 순서']
  };
  var LIMITS = Object.create(null);
  Object.keys(LIMIT_GROUPS).forEach(function (max) {
    LIMIT_GROUPS[max].forEach(function (name) { LIMITS[name] = Number(max); });
  });

  // 한 유형의 항목 이름들. 메일에는 '■ 이름' 아래에 적은 내용이 들어간다.
  function fields() { return Array.prototype.slice.call(arguments); }

  var TYPES = {
    support: {
      mailbox: 'support',
      en: { name: 'Support', hint: 'Please do not include passwords, tokens, keys or private conversation contents.' },
      ko: { name: '지원', hint: '비밀번호, 토큰, 키, 대화 내용은 적지 마세요.' },
      topics: {
        tech: {
          en: { label: 'Technical support', fields: fields('Product and version', 'Operating system', 'The problem', 'What you have tried') },
          ko: { label: '기술 지원', fields: fields('제품과 버전', '사용 환경(운영체제 등)', '겪고 있는 문제', '시도해 본 방법') }
        },
        bug: {
          en: { label: 'Bug report', fields: fields('Product and version', 'Operating system', 'What happened', 'Steps to reproduce', 'What you expected') },
          ko: { label: '버그 제보', fields: fields('제품과 버전', '사용 환경(운영체제 등)', '일어난 일', '다시 나타나게 하는 순서', '기대한 동작') }
        },
        howto: {
          en: { label: 'How to use', fields: fields('Product', 'What you want to do', 'Where you got stuck') },
          ko: { label: '사용법', fields: fields('제품', '하고 싶은 작업', '막힌 부분') }
        },
        feature: {
          en: { label: 'Feature request', fields: fields('Product', 'The feature you would like', 'When you would use it') },
          ko: { label: '기능 문의', fields: fields('제품', '원하는 기능', '필요한 상황') }
        }
      }
    },
    contact: {
      mailbox: 'contact',
      en: { name: 'General' },
      ko: { name: '일반 문의' },
      topics: {
        general: {
          en: { label: 'General', fields: fields('Your question') },
          ko: { label: '일반 문의', fields: fields('문의 내용') }
        },
        company: {
          en: { label: 'About the company', fields: fields('Name and organization', 'Your question') },
          ko: { label: '기업 관련', fields: fields('이름과 소속', '문의 내용') }
        },
        other: {
          en: { label: 'Something else', fields: fields('What it is about', 'Details') },
          ko: { label: '기타', fields: fields('어떤 일인가요', '자세한 내용') }
        }
      }
    },
    business: {
      mailbox: 'business',
      en: { name: 'Business' },
      ko: { name: '비즈니스' },
      topics: {
        proposal: {
          en: { label: 'Business proposal', fields: fields('Company and contact person', 'Proposal', 'Timeline', 'References') },
          ko: { label: '사업 제안', fields: fields('회사명과 담당자', '제안 내용', '희망 일정', '참고 자료') }
        },
        partnership: {
          en: { label: 'Partnership', fields: fields('Company and contact person', 'Kind of partnership', 'What each side brings', 'Timeline') },
          ko: { label: '제휴', fields: fields('회사명과 담당자', '제휴 형태', '서로 기대하는 것', '희망 일정') }
        },
        collab: {
          en: { label: 'Collaboration', fields: fields('Your name or team', 'What you would like to make together', 'Timeline', 'Previous work') },
          ko: { label: '협업', fields: fields('이름 또는 팀', '함께 하고 싶은 작업', '희망 일정', '이전 작업물') }
        },
        platform: {
          en: { label: 'Platform operator', fields: fields('Platform and your role', 'Product concerned', 'Reference or case number', 'Request and deadline') },
          ko: { label: '플랫폼 운영사', fields: fields('플랫폼과 담당 업무', '해당 제품', '참조 번호(사례 번호)', '요청 사항과 기한') }
        }
      }
    },
    billing: {
      mailbox: 'billing',
      en: { name: 'Billing', hint: 'Never send a full card number or your card security code.' },
      ko: { name: '결제', hint: '카드 번호 전체나 보안 코드(CVC)는 절대 적지 마세요.' },
      topics: {
        payment: {
          en: { label: 'Payment', fields: fields('Product', 'Store where you bought it', 'Order number', 'Purchase date', 'The problem') },
          ko: { label: '결제', fields: fields('제품', '구입한 곳(스토어)', '주문 번호', '결제일', '겪고 있는 문제') }
        },
        refund: {
          en: { label: 'Refund', fields: fields('Product', 'Store where you bought it', 'Order number', 'Purchase date', 'Reason for the refund') },
          ko: { label: '환불', fields: fields('제품', '구입한 곳(스토어)', '주문 번호', '결제일', '환불 사유') }
        },
        subscription: {
          en: { label: 'Subscription', fields: fields('Product', 'Store or payment service', 'Order or subscription number', 'Your request') },
          ko: { label: '구독', fields: fields('제품', '스토어 또는 결제 서비스', '주문 번호 또는 구독 번호', '요청 사항') }
        },
        invoice: {
          en: { label: 'Invoice', fields: fields('Name or company', 'Order number', 'Billing date and amount', 'Your request') },
          ko: { label: '청구', fields: fields('이름 또는 회사명', '주문 번호', '청구일과 금액', '요청 사항') }
        }
      }
    },
    security: {
      mailbox: 'security',
      en: { name: 'Security', hint: 'Please do not publish the issue until we reply. Do not include other people’s data or real passwords.' },
      ko: { name: '보안', hint: '답변을 받기 전에는 공개하지 말아 주세요. 다른 사람의 정보나 실제 비밀번호는 적지 마세요.' },
      topics: {
        vulnerability: {
          en: { label: 'Vulnerability', fields: fields('Product or address affected', 'What the vulnerability is', 'Steps to reproduce', 'Possible impact') },
          ko: { label: '취약점 제보', fields: fields('해당 제품 또는 주소', '취약점 설명', '재현 순서', '예상되는 영향') }
        },
        account: {
          en: { label: 'Compromised account', fields: fields('Product', 'What happened and when', 'What you would like us to do') },
          ko: { label: '계정 도용', fields: fields('제품', '일어난 일과 시점', '원하시는 조치') }
        },
        other: {
          en: { label: 'Other security matter', fields: fields('What it is about', 'Details') },
          ko: { label: '기타 보안', fields: fields('어떤 일인가요', '자세한 내용') }
        }
      }
    },
    privacy: {
      mailbox: 'privacy',
      en: { name: 'Privacy', hint: 'Do not send ID numbers, copies of ID documents or passwords.' },
      ko: { name: '개인정보', hint: '주민등록번호, 신분증 사본, 비밀번호는 보내지 마세요.' },
      topics: {
        access: {
          en: { label: 'Access or correction', fields: fields('Product', 'Account or identifier you used', 'What you want to see or correct') },
          ko: { label: '열람·정정', fields: fields('제품', '사용하신 계정 또는 식별 정보', '확인하거나 고칠 내용') }
        },
        deletion: {
          en: { label: 'Deletion', fields: fields('Product', 'Account or identifier you used', 'What you want deleted') },
          ko: { label: '삭제', fields: fields('제품', '사용하신 계정 또는 식별 정보', '삭제를 원하는 정보') }
        },
        question: {
          en: { label: 'Privacy question', fields: fields('Product', 'Your question') },
          ko: { label: '처리 문의', fields: fields('제품', '문의 내용') }
        }
      }
    }
  };

  var lang = document.documentElement.lang === 'ko' ? 'ko' : 'en';
  var ui = UI[lang];
  var form = document.getElementById('contact-form');
  var heading = document.getElementById('contact-title');
  var topicBox = document.getElementById('topics');
  var hint = document.getElementById('hint');
  var tag = document.getElementById('tag');
  var subject = document.getElementById('subject');
  var answersBox = document.getElementById('answers');
  var status = document.getElementById('status');
  var direct = !!(SEND.url && SEND.siteKey);
  var reply = document.getElementById('reply');
  var replyError = document.getElementById('reply-error');
  var trap = document.getElementById('website');
  var sendButton = form.querySelector('[type=submit]');
  var picker = document.getElementById('files');
  var fileList = document.getElementById('file-list');
  var fileError = document.getElementById('file-error');
  var fileUsage = document.getElementById('file-usage');
  var dropzone = document.getElementById('dropzone');
  // 고른 첨부 파일. 글과 달리 새로고침하면 남지 않는다.
  var attached = [];
  // 파일마다 만든 목록 줄. 미리보기는 방문자의 브라우저 메모리를 가리키는 임시 주소(blob:)로 그리며 어디에도 올리거나 저장하지 않는다.
  // 파일을 빼거나 다 보내면 그 주소를 거둔다.
  var rows = new Map();
  var viewer;
  var tokenAt = 0, gotToken = null;
  var widget, busy = false, checkFailed = false, checkShown = false;
  var langLink = document.querySelector('.site-header nav a[hreflang]');
  var langHref = langLink.getAttribute('href');

  var typeId, topicId;
  // 항목 이름별로 적은 내용. 유형이나 주제를 바꿔도 남고, 이름이 같은 항목에는 이어서 보인다.
  var answers = Object.create(null);
  var DRAFT = 'edenova-draft';

  function loadDraft() {
    answers = Object.create(null);
    subject.value = '';
    try {
      var draft = JSON.parse(sessionStorage.getItem(DRAFT)) || {};
      Object.keys(draft.answers || {}).forEach(function (name) { answers[name] = String(draft.answers[name]); });
      subject.value = draft.subject || '';
    } catch (e) {}
  }
  function saveDraft() {
    try { sessionStorage.setItem(DRAFT, JSON.stringify({ answers: answers, subject: subject.value })); } catch (e) {}
  }

  function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
  function topic() { return TYPES[typeId].topics[topicId][lang]; }
  function recipient() { return TYPES[typeId].mailbox + DOMAIN; }
  function title() { return (tag.textContent + ' ' + subject.value.trim()).trim(); }

  // 인사말은 화면에 보이지 않고 받는 메일에만 들어간다.
  function message() {
    return [ui.greeting].concat(topic().fields.map(function (name) {
      return '■ ' + name + '\n' + (answers[name] || '').replace(/\s+$/, '');
    })).join('\n\n');
  }

  function phrase(text, values) {
    return text.replace(/\{(\w+)\}/g, function (all, key) { return values[key].toLocaleString('en-US'); });
  }

  function grow(area) {
    area.style.height = 'auto';
    area.style.height = (area.scrollHeight + 2) + 'px';
  }
  function growAll() { Array.prototype.forEach.call(answersBox.querySelectorAll('textarea'), grow); }

  // 고른 유형의 항목과 입력 칸을 만든다.
  function fill() {
    var shown = topic().fields;
    tag.textContent = '[' + topic().label + ']';
    answersBox.textContent = '';
    shown.forEach(function (name, index) {
      var max = LIMITS[name];
      var count = document.createElement('small');
      var label = document.createElement('label');
      var text = document.createElement('span');
      var area = document.createElement('textarea');
      label.className = 'answer';
      text.textContent = name;
      area.className = 'control';
      area.rows = 2;
      area.spellcheck = false;
      area.value = answers[name] || '';
      area.placeholder = HINTS[lang][name] || '';
      // 글자 수가 항목 이름에 섞여 읽히지 않게 이름과 설명을 따로 잇는다.
      text.id = 'answer-name-' + index;
      count.id = 'answer-count-' + index;
      count.className = 'count';
      area.setAttribute('aria-labelledby', text.id);
      area.setAttribute('aria-describedby', count.id);
      // 글자 수는 한도의 80%를 넘겼을 때만 보인다.
      function measure() {
        var used = area.value.length;
        var over = used - max;
        count.hidden = used < max * 0.8;
        count.textContent = count.hidden ? '' : phrase(over > 0 ? ui.countOver : ui.count, { used: used, max: max, over: over });
        label.classList.toggle('over', over > 0);
        area.setAttribute('aria-invalid', over > 0);
      }
      area.addEventListener('input', function () { answers[name] = area.value; saveDraft(); measure(); grow(area); });
      measure();
      label.appendChild(text);
      label.appendChild(area);
      label.appendChild(count);
      answersBox.appendChild(label);
    });
    growAll();
    var hidden = Object.keys(answers).some(function (name) { return answers[name].trim() && shown.indexOf(name) < 0; });
    status.textContent = hidden ? ui.kept : '';
  }

  function select(type, topic) {
    typeId = type;
    var topics = TYPES[typeId].topics;
    topicId = own(topics, topic) ? topic : Object.keys(topics)[0];

    heading.textContent = TYPES[typeId][lang].name;
    document.title = heading.textContent + ' — Edenova Games';
    document.querySelector('.topic-icon[data-type="' + typeId + '"]').removeAttribute('hidden');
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
    // 안내는 적거나 하면 안 되는 것이 있는 유형에만 둔다.
    hint.textContent = TYPES[typeId][lang].hint || '';
    hint.hidden = !hint.textContent;
    fill();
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

  // 한도를 넘긴 칸이 있으면 그 칸에 알리고 true.
  function overLimit() {
    var areas = answersBox.querySelectorAll('textarea');
    return topic().fields.some(function (name, index) {
      var max = LIMITS[name];
      var over = areas[index].value.length - max;
      if (over <= 0) return false;
      // 긴 설명 칸만, 첨부할 수 있을 때 파일을 권한다.
      warn(phrase(ui.tooMany, { max: max, over: over }) + (direct && max >= 1000 ? ui.attachLong : ''), areas[index]);
      return true;
    });
  }

  function send(via) {
    if (overLimit()) return;
    var to = recipient();
    var text = message();
    var url = composeUrl(via, to, title(), text);
    var long = url.length > (via === 'app' ? MAX_MAILTO : MAX_WEB);
    if (long) {
      if (!copy(text)) { status.textContent = ui.copyFailed + to; return; }
      url = composeUrl(via, to, title(), ui.pasteHere);
    }
    status.textContent = long ? ui.tooLong : (via === 'app' ? ui.openedApp : ui.openedWeb);
    if (via === 'app') location.href = url;
    else window.open(url, '_blank', 'noopener,noreferrer');
  }

  subject.addEventListener('input', saveDraft);

  function written() {
    return topic().fields.some(function (name) { return (answers[name] || '').trim(); });
  }

  // 상태 글은 버튼 아래에 있어, 화면 밖이면 보이도록 옮긴다.
  function say(text) {
    status.textContent = text;
    status.scrollIntoView({ block: 'nearest' });
  }

  // 빠뜨린 칸에는 브라우저의 말풍선을 띄운다. 무엇이든 입력하면 지운다.
  function warn(text, field) {
    status.textContent = text;
    field.setCustomValidity(text);
    field.reportValidity();
  }

  // 받을 수 없는 주소는 보내기를 기다리지 않고 칸 바로 아래에 알린다.
  function replyAllowed() {
    var text = OWN_NAME.test(reply.value) ? ui.ownAddress : OWN_DOMAIN.test(reply.value) ? ui.ownReply : '';
    // 같은 글을 다시 넣으면 화면 읽기 프로그램이 글자마다 되풀이해 읽는다.
    if (replyError.textContent !== text) replyError.textContent = text;
    reply.setAttribute('aria-invalid', !!text);
    return !text;
  }

  function setBusy(on) {
    busy = sendButton.disabled = dropzone.disabled = on;
    sendButton.setAttribute('aria-busy', on);
    sendButton.textContent = on ? ui.sending : ui.send;
  }

  function fileSize(bytes) {
    return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  // 이미지를 화면 가득 보인다. 닫기 단추, Esc, 바깥을 누르면 닫힌다.
  function view(file, url) {
    if (!viewer) {
      viewer = document.createElement('dialog');
      viewer.className = 'file-viewer';
      viewer.setAttribute('aria-labelledby', 'file-viewer-name');
      viewer.innerHTML = '<div class="file-viewer-bar"><span id="file-viewer-name"></span><small></small>'
        + '<button type="button" class="ghost-button"></button></div><img alt="" draggable="false">';
      var close = viewer.querySelector('button');
      close.textContent = ui.closeView;
      close.addEventListener('click', function () { viewer.close(); });
      // 안쪽은 내용이 빈틈없이 채우므로, 대상이 상자 자신이면 바깥을 누른 것이다.
      viewer.addEventListener('click', function (event) { if (event.target === viewer) viewer.close(); });
      document.body.appendChild(viewer);
    }
    viewer.querySelector('span').textContent = file.name;
    viewer.querySelector('small').textContent = fileSize(file.size);
    viewer.querySelector('img').src = url;
    viewer.showModal();
  }

  function fileRow(file) {
    var item = document.createElement('li');
    var thumb = document.createElement('span');
    var info = document.createElement('div');
    var name = document.createElement('span');
    var size = document.createElement('small');
    var remove = document.createElement('button');
    var url = IMAGE_NAME.test(file.name) ? URL.createObjectURL(file) : '';
    thumb.className = 'file-thumb';
    thumb.textContent = file.name.slice(file.name.lastIndexOf('.') + 1).toUpperCase();
    thumb.setAttribute('aria-hidden', 'true');
    if (url) {
      var image = new Image();
      image.alt = '';
      image.draggable = false;
      // 그려진 뒤에야 바꿔 넣어 깨진 그림이 보이지 않게 한다.
      image.onload = function () {
        var open = document.createElement('button');
        open.type = 'button';
        open.className = 'file-thumb';
        open.setAttribute('aria-label', ui.viewFile + ': ' + file.name);
        open.addEventListener('click', function () { view(file, url); });
        open.appendChild(image);
        item.replaceChild(open, thumb);
      };
      image.src = url;
    }
    info.className = 'file-info';
    name.textContent = file.name;
    size.textContent = fileSize(file.size);
    remove.type = 'button';
    remove.className = 'file-remove';
    remove.textContent = ui.removeFile;
    remove.setAttribute('aria-label', ui.removeFile + ': ' + file.name);
    remove.addEventListener('click', function () {
      attached.splice(attached.indexOf(file), 1);
      fileError.textContent = '';
      showFiles();
      dropzone.focus();
    });
    info.appendChild(name);
    info.appendChild(size);
    item.appendChild(thumb);
    item.appendChild(info);
    item.appendChild(remove);
    return { item: item, url: url };
  }

  // 남은 줄은 다시 만들지 않는다. 다시 만들면 GIF 가 처음부터 돌고 미리보기가 깜빡인다.
  function showFiles() {
    rows.forEach(function (row, file) {
      if (attached.indexOf(file) >= 0) return;
      row.item.remove();
      if (row.url) URL.revokeObjectURL(row.url);
      rows.delete(file);
    });
    attached.forEach(function (file) {
      if (rows.has(file)) return;
      rows.set(file, fileRow(file));
      fileList.appendChild(rows.get(file).item);
    });
    var total = attachedBytes();
    fileUsage.hidden = !attached.length;
    fileUsage.querySelector('.usage-count').textContent = phrase(ui.fileUsage, { count: attached.length, maxCount: MAX_FILES });
    fileUsage.querySelector('.usage-size').textContent = fileSize(total) + ' / ' + MAX_FILE_MB + ' MB';
    fileUsage.querySelector('.usage-bar span').style.width = total / MAX_FILE_BYTES * 100 + '%';
  }

  function attachedBytes() {
    return attached.reduce(function (sum, file) { return sum + file.size; }, 0);
  }

  // 추가하지 못한 파일을 이유별로 한 줄씩 이름과 함께 알린다.
  function showRejected(rejected) {
    fileError.textContent = Object.keys(rejected).map(function (reason) {
      var names = rejected[reason];
      return phrase(ui[reason], { count: MAX_FILES, size: MAX_FILE_MB }) + names.slice(0, 3).join(', ')
        + (names.length > 3 ? phrase(ui.fileMore, { more: names.length - 3 }) : '');
    }).join('\n');
  }

  function addFiles(files) {
    var total = attachedBytes();
    var rejected = {};
    function reject(reason, file) { (rejected[reason] = rejected[reason] || []).push(file.name); }
    Array.prototype.forEach.call(files, function (file) {
      var same = attached.some(function (other) {
        return other.name === file.name && other.size === file.size && other.lastModified === file.lastModified;
      });
      if (same) return;
      if (!FILE_NAME.test(file.name)) reject('fileType', file);
      else if (!file.size) reject('fileEmpty', file);
      else if (attached.length >= MAX_FILES) reject('fileCount', file);
      else if (total + file.size > MAX_FILE_BYTES) reject('fileTotal', file);
      else { attached.push(file); total += file.size; }
    });
    showRejected(rejected);
    showFiles();
  }

  // 파일은 화면 어디에 놓아도 첨부한다. 상자를 빗나갔다고 브라우저가 그 파일을 열어 작성 화면을 떠나는 일도 막는다.
  function acceptDrops() {
    var timer;
    function hasFiles(event) { return Array.prototype.indexOf.call(event.dataTransfer.types, 'Files') >= 0; }
    function ready() { return !busy && !form.hidden && !(viewer && viewer.open); }
    // 끄는 동안에는 dragover 가 계속 온다. 나갔다는 신호를 놓쳐도 dragover 가 끊기면 표시를 지운다.
    function mark(on) {
      clearTimeout(timer);
      document.body.classList.toggle('file-drag', on);
      if (on) timer = setTimeout(mark, 1000, false);
    }
    document.body.setAttribute('data-drop', phrase(ui.fileDrop, { size: MAX_FILE_MB }));
    ['dragenter', 'dragover'].forEach(function (type) {
      window.addEventListener(type, function (event) {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = ready() ? 'copy' : 'none';
        mark(ready());
      });
    });
    // 다음 요소(relatedTarget)가 없으면 창을 벗어났거나 취소한 것이다. 늘 비워 보내는 브라우저도 있어, 곧 dragover 가 이어지면 지우지 않는다.
    window.addEventListener('dragleave', function (event) {
      if (event.relatedTarget) return;
      clearTimeout(timer);
      timer = setTimeout(mark, 100, false);
    });
    window.addEventListener('drop', function (event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      mark(false);
      if (!ready()) return;
      addFiles(event.dataTransfer.files);
      document.getElementById('file-field').scrollIntoView({ block: 'nearest' });
    });
  }

  // 파일 내용은 메일에 그대로 넣을 수 있게 76자마다 줄을 나눈 base64 로 보낸다. Worker 는 이것을 바꾸지 않고 흘려보내기만 한다.
  function encodeFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var data = reader.result.slice(reader.result.indexOf(',') + 1);
        resolve({ name: file.name, data: new Blob([data.replace(/.{76}/g, '$&\r\n')]) });
      };
      reader.onerror = function () { reject(new Error('file')); };
      reader.readAsDataURL(file);
    });
  }

  // 보낸 뒤에는 양식 대신 접수 결과를 보인다.
  function showDone(ticket, address) {
    function add(parent, tag, className, text) {
      var element = document.createElement(tag);
      if (className) element.className = className;
      if (text) element.textContent = text;
      parent.appendChild(element);
      return element;
    }
    var done = document.createElement('div');
    done.className = 'contact-panel done';
    add(done, 'div', 'done-mark').setAttribute('aria-hidden', 'true');
    var doneTitle = add(done, 'h2', '', ui.doneTitle);
    doneTitle.tabIndex = -1;
    var facts = add(done, 'dl', 'done-facts');
    if (ticket) { add(facts, 'dt', '', ui.ticket); add(facts, 'dd', 'done-ticket', ticket); }
    add(facts, 'dt', '', ui.replyAt);
    add(facts, 'dd', '', address);
    var row = add(done, 'div', 'send-row');
    var again = add(row, 'button', 'primary-link', ui.again);
    again.type = 'button';
    again.addEventListener('click', function () {
      done.remove();
      form.hidden = false;
      fill();
      if (widget !== undefined) window.turnstile.reset(widget);
      form.scrollIntoView();
    });
    add(row, 'a', 'ghost-button', ui.home).href = './';
    form.hidden = true;
    form.parentNode.appendChild(done);
    doneTitle.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'center' });
  }

  // 스팸 확인 값은 5분만 유효하고, 서버는 파일이 다 올라온 뒤에야 확인한다. 올리는 동안 만료되지 않게 오래된 값은 먼저 새로 받는다.
  function freshToken(token) {
    if (Date.now() - tokenAt < 60000) return token;
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { gotToken = null; reject(new Error('check')); }, 60000);
      gotToken = function (value) { gotToken = null; clearTimeout(timer); say(''); resolve(value); };
      window.turnstile.reset(widget);
    });
  }

  function sendDirect() {
    if (busy) return;
    var address = reply.value.trim();
    if (!replyAllowed()) { say(''); reply.focus(); return; }
    if (!address || !reply.checkValidity()) { warn(ui.needReply, reply); return; }
    if (!written()) { warn(ui.needText, answersBox.querySelector('textarea')); return; }
    if (overLimit()) return;
    var token = widget !== undefined && window.turnstile.getResponse(widget);
    if (!token) { say(checkFailed ? ui.sendFailed : checkShown ? ui.needCheck : ui.checking); return; }
    setBusy(true);
    say('');
    var sentFields = topic().fields;
    var sentFiles = attached.slice();
    // 파일을 읽는 사이에 주제를 바꿔도 누를 때의 내용을 보낸다.
    var data = { type: typeId, topic: topicId, lang: lang, replyTo: address, subject: title(), body: message(), token: token, website: trap.value };
    Promise.all([sentFiles.length ? freshToken(token) : token].concat(sentFiles.map(encodeFile))).then(function (files) {
      data.token = files.shift();
      // 글 JSON 뒤에 파일 내용을 그대로 잇는다. ?head= 는 JSON 의 바이트 수다.
      if (files.length) data.files = files.map(function (file) { return { name: file.name, size: file.data.size }; });
      var head = new Blob([JSON.stringify(data)]);
      return fetch(SEND.url + '?head=' + head.size, {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: new Blob([head].concat(files.map(function (file) { return file.data; }))),
        // 응답이 없으면 '보내는 중'에 머물지 않고 실패를 알린다. 파일은 올리는 데 오래 걸릴 수 있다.
        signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(files.length ? 180000 : 40000) : undefined
      });
    }).then(function (response) {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    }).then(function (result) {
      // 보낸 글은 지워 같은 문의를 두 번 보내지 않게 한다.
      sentFields.forEach(function (name) { delete answers[name]; });
      subject.value = '';
      attached = attached.filter(function (file) { return sentFiles.indexOf(file) < 0; });
      fileError.textContent = '';
      // 보내는 동안 열어 둔 미리보기는 닫는다.
      if (viewer) viewer.close();
      showFiles();
      saveDraft();
      fill();
      showDone(result.ticket, address);
    }).catch(function (error) {
      say(error.message === 'file' ? ui.fileRead : ui.sendFailed);
    }).then(function () {
      setBusy(false);
      // 확인 값은 한 번만 쓸 수 있다.
      window.turnstile.reset(widget);
    });
  }

  // 원클릭 전송이 켜지면 답장 주소 칸을 보이고 메일 화면 버튼들은 없앤다.
  function useDirect() {
    document.getElementById('reply-field').hidden = false;
    reply.addEventListener('input', replyAllowed);
    document.getElementById('file-field').hidden = false;
    document.getElementById('file-rule').textContent = phrase(ui.fileRule, { count: MAX_FILES, size: MAX_FILE_MB });
    Object.keys(FORMATS).forEach(function (kind) {
      var name = document.createElement('dt');
      var list = document.createElement('dd');
      name.textContent = ui.formats[kind];
      list.textContent = FORMATS[kind].join(', ').toUpperCase();
      document.getElementById('file-formats').append(name, list);
    });
    // 확장자 목록은 '!' 를 눌렀을 때만 보인다. 다시 누르거나, Esc 를 누르거나, 바깥을 누르거나, 초점이 다른 곳으로 가면 닫는다.
    var formats = document.getElementById('file-formats');
    var formatsToggle = document.getElementById('formats-toggle');
    function showFormats(on) { formats.hidden = !on; formatsToggle.setAttribute('aria-expanded', on); }
    formatsToggle.addEventListener('click', function () { showFormats(formats.hidden); });
    ['click', 'focusin'].forEach(function (type) {
      document.addEventListener(type, function (event) {
        if (!formats.contains(event.target) && event.target !== formatsToggle) showFormats(false);
      });
    });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') showFormats(false); });
    picker.accept = '.' + EXTENSIONS.join(',.');
    // 상자 전체가 하나의 버튼이다. 어디를 눌러도(키보드의 Enter·Space 도) 고르는 창을 연다.
    dropzone.addEventListener('click', function () { picker.click(); });
    acceptDrops();
    picker.addEventListener('change', function () {
      addFiles(picker.files);
      // 지운 파일을 다시 고를 수 있게 비운다.
      picker.value = '';
    });
    document.getElementById('send-gmail').remove();
    document.getElementById('send-outlook').remove();
    sendButton.textContent = ui.send;
    document.getElementById('send-note').remove();
    var script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    // 이렇게 넣은 스크립트는 async 라서 turnstile.ready() 를 부르면 오류가 난다. onload 에서 바로 그린다.
    script.onload = function () {
      // 스팸 확인 상자는 방문자가 직접 눌러야 할 때만 보인다.
      widget = window.turnstile.render('#turnstile', {
        sitekey: SEND.siteKey, theme: 'dark', language: lang, appearance: 'interaction-only',
        // 확인에 실패해도 상자가 안 보일 수 있어, 기억해 두고 보내기를 누를 때 알린다. 다시 통과하면 지운다.
        callback: function (value) { checkFailed = false; tokenAt = Date.now(); if (gotToken) gotToken(value); },
        'error-callback': function () { checkFailed = true; return true; },
        'unsupported-callback': function () { checkFailed = true; },
        'before-interactive-callback': function () { checkShown = true; if (gotToken) say(ui.needCheck); },
        'after-interactive-callback': function () { checkShown = false; }
      });
    };
    script.onerror = function () { checkFailed = true; say(ui.sendFailed); };
    document.head.appendChild(script);
  }
  topicBox.addEventListener('change', function (event) {
    topicId = event.target.value;
    fill();
    remember();
  });
  form.addEventListener('input', function () {
    Array.prototype.forEach.call(form.querySelectorAll('input, textarea'), function (field) {
      // 빠뜨렸다는 안내는 채우기 시작하면 지운다.
      if (field.validity.customError && status.textContent === field.validationMessage) status.textContent = '';
      field.setCustomValidity('');
    });
  });
  window.addEventListener('resize', growAll);
  if (document.fonts) document.fonts.ready.then(growAll);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (direct) sendDirect(); else send('app');
  });
  form.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); form.requestSubmit(); }
    // 제목이나 이메일 칸의 Enter 로 바로 보내지 않고 첫 항목으로 넘어간다.
    else if (event.key === 'Enter' && (event.target === subject || event.target === reply) && !event.isComposing) {
      event.preventDefault();
      answersBox.querySelector('textarea').focus();
    }
  });
  document.getElementById('send-gmail').addEventListener('click', function () { send('gmail'); });
  document.getElementById('send-outlook').addEventListener('click', function () { send('outlook'); });
  document.getElementById('copy-all').addEventListener('click', function () {
    var text = ui.to + recipient() + '\n' + ui.subject + title() + '\n\n' + message();
    status.textContent = copy(text) ? ui.copied : ui.copyFailed + recipient();
  });

  var params = new URLSearchParams(location.search);
  // 주제 없이 들어오면 고르는 화면으로 보낸다.
  if (!own(TYPES, params.get('type'))) { location.replace('contact'); return; }
  form.hidden = false;
  if (direct) useDirect();
  loadDraft();
  select(params.get('type'), params.get('topic'));
  remember();
  // 뒤로 가기로 되살아난 화면에는 그 뒤에 적은 글을 다시 채운다.
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) { loadDraft(); fill(); }
  });
})();
