/* JEV 보안 사례·온톨로지 메뉴의 데이터 원본. 실행하면 jev-cases.json을 만든다.
 * 규칙: 확인한 것만 쓴다. 근거 수준은 lvl(공식, 보도, 제3자, 내 해석)로 구분한다.
 * 공격 코드나 실제로 쓸 수 있는 공격 문자열은 넣지 않는다. */
import fs from 'node:fs/promises';
import nodeCrypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));

const sources={
 bn26_blog:{t:'Binance 블로그: Initial Findings and Response Update (2026-11-03 기준 조치 포함)',u:'https://www.binance.com/en/blog/education/3229153443759566763',st:'열람 확인',n:'회사 공식 글. 본문을 읽었으나 회사 주장이며 외부 검증 전'},
 bn26_rec:{t:'Binance 공지: Security Incident Recovery Update #3 (2026-10-31)',u:'https://www.binance.com/en/support/announcement/detail/1fdf1f61559c401da0435895ffcccb62',st:'검색 발췌 확인',n:'보전 비율 90% 시점 공지. 발췌만 봄'},
 bn19_ann:{t:'Binance 공지: Security Breach Update (2019-05-07 게시, 2026-10-30 갱신)',u:'https://www.binance.com/en/support/announcement/detail/360028031711',st:'검색 발췌 확인',n:'2019 사건 공지이며 2026-10-30에 2026 사건 안내 한 줄이 덧붙음'},
 cha26:{t:'Chainalysis: The $6.4 Billion Binance Hack, Tracing the North Korea Link (2026-10-30)',u:'https://www.chainalysis.com/blog/binance-exploit-latest-findings-and-response',st:'검색 발췌 확인',n:'민간 분석 회사의 평가. 온체인 관측 기반'},
 fbi26:{t:'FBI: North Korea Responsible for $6 Billion+ Binance Attack (2026-10-31)',u:'https://www.fbi.gov/investigate/cyber/alerts/2026/north-korea-responsible-for-6-billion-binance-attack',st:'검색 발췌 확인',n:'정부 기관 발표. 북한 책임, 이 활동을 TraderTraitor로 지칭'},
 dec26:{t:'Decrypt: TRM and Chainalysis tie the Binance hack to TraderTraitor (2026-10-30)',u:'https://decrypt.co/382224/trm-and-chainalysis-tie-6-4b-binance-hack-to-north-koreas-tradertraitor',st:'검색 발췌 확인',n:'언론 보도. TRM은 high confidence라고 밝힘'},
 ct26:{t:'Cointelegraph: Binance record $6.3B crypto hack as it happened (2026-10-30)',u:'http://cointelegraph.com/news/live-updates-binance-63b-hack-linked-to-north-koreas-tradertraitor',st:'검색 발췌 확인',n:'라이브 보도. 임원 발언을 전함. 원문 전체는 읽지 않음'},
 sw26:{t:'SecurityWeek: $6 Billion Binance Hack Bears Hallmarks of TraderTraitor (2026-10-30)',u:'https://www.securityweek.com/6-billion-binance-hack-bears-hallmarks-of-north-koreas-tradertraitor',st:'검색 발췌 확인',n:'언론 보도. 이 시점 Binance는 해커를 공개 특정하지 않았다고 서술'},
 attack_t1566:{t:'MITRE ATT&CK T1566 Phishing',u:'https://attack.mitre.org/techniques/T1566',st:'검색 발췌 확인',n:'공식 분류 체계'},
 attack_t1204:{t:'MITRE ATT&CK T1204 User Execution',u:'https://attack.mitre.org/techniques/T1204',st:'검색 발췌 확인',n:'공식 분류 체계'},
 attack_t1078:{t:'MITRE ATT&CK T1078 Valid Accounts',u:'https://attack.mitre.org/techniques/T1078',st:'검색 발췌 확인',n:'공식 분류 체계'},
 attack_t1190:{t:'MITRE ATT&CK T1190 Exploit Public-Facing Application',u:'https://attack.mitre.org/techniques/T1190',st:'검색 발췌 확인',n:'공식 분류 체계'},
 attack_t1195:{t:'MITRE ATT&CK T1195 Supply Chain Compromise',u:'https://attack.mitre.org/techniques/T1195',st:'검색 발췌 확인',n:'하위 T1195.001은 의존성·개발 도구 침해'},
 attack_t1059:{t:'MITRE ATT&CK T1059 Command and Scripting Interpreter',u:'https://attack.mitre.org/techniques/T1059',st:'검색 발췌 확인',n:'공식 분류 체계'},
 cve4577:{t:'CVE 레코드: CVE-2024-4577 Argument Injection in PHP-CGI',u:'https://www.cve.org/CVERecord?id=CVE-2024-4577',st:'검색 발췌 확인',n:'PHP Group이 CNA. 영향 버전과 조건이 적혀 있음'},
 nvd4577:{t:'NVD: CVE-2024-4577',u:'https://nvd.nist.gov/vuln/detail/cve-2024-4577',st:'검색 발췌 확인',n:'설명은 CVE 레코드와 같음'},
 ghsa4577:{t:'php-src 보안 권고 GHSA-3qgc-jrrr-25jv',u:'https://github.com/php/php-src/security/advisories/GHSA-3qgc-jrrr-25jv',st:'검색 발췌 확인',n:'DEVCORE의 Orange Tsai가 제보. 수정 버전 8.3.8, 8.2.20, 8.1.29'},
 php_unser:{t:'PHP 매뉴얼: unserialize()',u:'https://www.php.net/manual/en/function.unserialize.php',st:'열람 확인',n:'공식 매뉴얼. 신뢰할 수 없는 입력 금지 경고를 읽음'},
 cwe502:{t:'CWE-502 Deserialization of Untrusted Data',u:'https://cwe.mitre.org/data/definitions/502.html',st:'검색 발췌 확인',n:'공식 분류 체계'},
 cwe1321:{t:'CWE-1321 Improperly Controlled Modification of Object Prototype Attributes',u:'https://cwe.mitre.org/data/definitions/1321.html',st:'열람 확인',n:'공식 분류 체계. 예시와 완화 방법을 읽음'},
 socket25:{t:'Socket: npm author Qix compromised via phishing email (2025-09-08)',u:'https://socket.dev/blog/npm-author-qix-compromised-in-major-supply-chain-attack',st:'검색 발췌 확인',n:'보안 회사 분석. 메인테이너가 가짜 2FA 재설정 메일에 당함'},
 wiz25:{t:'Wiz: Widespread npm supply chain attack (2025-09-09)',u:'https://www.wiz.io/blog/widespread-npm-supply-chain-attack-breaking-down-impact-scope-across-debug-chalk',st:'검색 발췌 확인',n:'노출 약 2시간, 지갑 하이재킹 목적. 수치는 Wiz 텔레메트리 기준'},
 chalk656:{t:'chalk 이슈 #656: Version 5.6.1 published to npm is compromised',u:'https://github.com/chalk/chalk/issues/656',st:'검색 발췌 확인',n:'메인테이너 공지. 악성 버전은 약 2시간 노출'},
 snyk25:{t:'Snyk: npm supply chain attack via open source maintainer compromise',u:'https://snyk.io/blog/npm-supply-chain-attack-via-open-source-maintainer-compromise',st:'검색 발췌 확인',n:'영향 패키지 목록과 목적(지갑 거래 주소 바꿔치기)'},
 sa25:{t:'Security Affairs: Supply chain attack targets npm (2025-09-09)',u:'https://securityaffairs.com/182030/security/supply-chain-attack-targets-npm-2-billion-weekly-npm-downloads-exposed.html',st:'검색 발췌 확인',n:'보도. 영향 패키지 주간 다운로드 합계 20억 이상이라고 서술'},
 d3fend:{t:'MITRE D3FEND',u:'https://d3fend.mitre.org/',st:'검색 발췌 확인',n:'방어 기법의 지식그래프. harden, detect, isolate, deceive, evict 범주'}
};

const WF={sec:'security_incidents',trace:'agent_trace_observability'};

const cases=[
{id:'bn26',title:'Binance 2026-10-29 사건: 내부 서명 서비스 침해',date:'2026-10-29',stack:'일반',kind:'사건',
 summary:'가짜 채용 면접으로 엔지니어 한 명의 업무 PC가 뚫린 뒤, 내부 AI 도구와 탈취한 배포 토큰을 거쳐 지갑 서명 서비스까지 접근한 사건. 수치와 경로는 Binance 공식 글 기준이고, 귀속은 별도 출처로 나눠 본다.',
 facts:[
  ['영향 자산 약 63.4억 달러, 동결 또는 차단 약 28.5억 달러(대조 작업 전, 시세 변동 영향)','bn26_blog','회사 주장'],
  ['손실은 회사가 부담. 2026-10-31 기준 영향 토큰 자산의 98% 보전','bn26_blog','회사 주장'],
  ['2026-09 가짜 채용 면접으로 접근해 "과제" 저장소를 업무 PC에 내려받게 함. 설치 과정에서 악성 코드가 실행됨','bn26_blog','회사 주장'],
  ['개발 도구 구성요소(pyenv)를 악성 버전으로 바꿔치기. 0-day라서 엔드포인트 보안이 탐지하지 못함','bn26_blog','회사 주장'],
  ['2026-10-20 공격자가 장악한 PC에서 내부 AI 도구를 이용해 지갑 DevOps 엔지니어 A와 엔지니어 C를 장악. A의 PC에서 컨테이너 배포 권한 토큰을 발견','bn26_blog','회사 주장'],
  ['2026-10-29 17:15~19:56에 C의 PC에서 A의 토큰으로 컨테이너를 배포하고 악성 스크립트 실행','bn26_blog','회사 주장'],
  ['20:05~20:09 UTC에 핫월렛 5곳이 XRP 2억 3,346만 개를 공격자 주소로 전송. 내부 경보 후 조사 시작','bn26_blog','회사 주장'],
  ['귀속: FBI는 북한 책임이라고 발표하고 이 활동을 TraderTraitor로 지칭(2026-10-31)','fbi26','정부 발표'],
  ['귀속: Chainalysis와 TRM Labs가 TraderTraitor로 평가. Chainalysis는 전달 Bitget 탈취 자금과의 온체인 혼합을 근거로 듦','cha26','민간 평가'],
  ['이 글에서 읽은 Binance 블로그 본문은 이번 사건의 귀속을 서술하지 않음. SecurityWeek(10/30)은 Binance가 해커를 공개 특정하지 않았다고 전함','sw26','보도']
 ],
 timeline:[['2026-09','가짜 채용 면접, 악성 저장소 실행, pyenv 교체','bn26_blog'],['2026-10-20','내부 AI 도구로 엔지니어 A, C 장악, 배포 토큰 발견','bn26_blog'],['2026-10-29 17:15~19:56','C의 PC에서 토큰 사용, 컨테이너 배포, 악성 스크립트 실행','bn26_blog'],['2026-10-29 20:05~20:09 UTC','핫월렛에서 대량 전송 시작','bn26_blog'],['2026-10-30','Chainalysis 평가 공개, Binance 보전 공지 갱신','cha26'],['2026-10-31','FBI 발표, 보전 98%','fbi26'],['2026-11-03','Binance 초기 조사 결과와 조치 공개','bn26_blog']],
 attack:[['T1566','Phishing','가짜 채용 면접 접근(서비스 경유 스피어피싱 계열)','attack_t1566'],['T1204','User Execution','"과제" 저장소를 업무 PC에서 실행','attack_t1204'],['T1059','Command and Scripting Interpreter','설치 과정에서 스크립트 실행','attack_t1059'],['T1078','Valid Accounts','탈취한 배포 토큰으로 정상 권한처럼 행동','attack_t1078']],
 attackNote:'이 매핑은 공식 글의 서술을 보고 교육용으로 붙인 내 해석입니다. Binance나 MITRE가 이 사건에 붙인 공식 분류가 아닙니다.',
 cwe:[],
 controls:[['격리','채용 과제 코드는 업무 PC가 아닌 일회용 가상 환경에서만 실행한다'],['무결성','개발 도구 실행 파일의 해시를 허용 목록과 비교한다(아래 실습)'],['최소권한','내부 AI 도구가 읽을 수 있는 PC와 비밀을 제한하고 호출 기록을 남긴다'],['토큰','배포 토큰은 짧은 수명, 범위 제한, 사용 위치 제한을 둔다'],['승인','지갑 서명 요청은 일반 출금 경로 밖에서 만들어지면 거절하고 한도와 이중 승인을 둔다'],['탐지','AI 도구 호출과 컨테이너 배포를 같은 시간축에 놓고 이상 행동을 본다'],['교육','채용 사칭 시나리오를 훈련에 넣는다']],
 jev:[[WF.sec,'알림이 진짜 위협인지, 정상 업무인지, 확인이 더 필요한지'],[WF.trace,'내부 AI 도구 호출 기록에서 권한을 넘은 행동이 있었는지']],
 biz:'보안 제품 가설 예시: 개발자 PC의 도구 변조와 AI 에이전트 권한 남용을 한 화면에 묶어 보여 주는 탐지. 시장 규모나 가격은 이 자료에서 확인하지 않았으므로 직접 조사해 채우세요.',
 caveats:['시각 표기가 출처마다 다릅니다: Binance 글은 17:15~19:56(시간대 미표기), 핫월렛 전송은 20:05 UTC, Chainalysis는 오후 4:20 ET, TRM은 오후 4:05 ET 무렵. 같은 사건의 다른 단계일 수 있어 하나로 합치지 않았습니다.','피해액과 동결액은 출처와 시점마다 다릅니다(아래 충돌 표).','침투 경로 서술은 회사 글 하나에 의존합니다. 독립 검증은 아직 없다고 보고 쓰세요.','Bybit 사건과의 연관은 이 자료에서 확인하지 않았습니다.'],
 practice:{title:'개발 도구 바꿔치기 탐지(해시 비교)',min:15,steps:['허용 목록에 도구 이름과 해시를 넣는다','현재 값과 비교해 다른 항목을 표시한다','다른 항목이 나오면 실행을 멈추고 보안팀에 알린다'],
  code:{lang:'js',run:'node tool-hash.js',code:"const crypto = require('crypto');\nconst sha = (s) => crypto.createHash('sha256').update(s).digest('hex');\n// 가상 예시: 실제 파일 대신 문자열 사용\nconst allow = { pyenv: sha('#!/bin/sh\\necho pyenv 2.8.0\\n') };\nconst now = { pyenv: sha('#!/bin/sh\\necho changed\\n'), git: sha('git') };\nfor (const name of Object.keys(now)) {\n  if (!allow[name]) console.log(name + ': 허용 목록에 없음');\n  else console.log(name + ': ' + (allow[name] === now[name] ? '정상' : '변조 의심 (해시 다름)'));\n}",expect:'pyenv: 변조 의심 (해시 다름)\ngit: 허용 목록에 없음',verified:'미실행'}},
 graph:{
  nodes:[['a1','공격자','actor',0,1,'bn26_blog','귀속은 오른쪽 아래 "귀속 주장" 노드를 보세요. 이 노드는 이름을 붙이지 않았습니다.'],
   ['t1','가짜 채용 면접','technique',1,0,'bn26_blog','9월. 구직 플랫폼으로 접근해 영상 면접 2회 후 과제 설치 요구'],
   ['m1','엔지니어 B 업무 PC','asset',2,0,'bn26_blog','악성 저장소 실행, pyenv 교체'],
   ['t2','pyenv 바꿔치기','technique',1,1,'bn26_blog','개발 도구 구성요소를 악성 버전으로 교체하고 외부 서버와 통신'],
   ['m2','내부 AI 도구','asset',2,1,'bn26_blog','10/20 이 도구로 엔지니어 A, C를 장악'],
   ['m3','배포 토큰(엔지니어 A)','credential',2,2,'bn26_blog','컨테이너 배포 권한'],
   ['t3','컨테이너 배포','technique',3,2,'bn26_blog','10/29 엔지니어 C의 PC에서 A의 토큰으로 실행'],
   ['m4','지갑 서명 서비스','asset',3,1,'bn26_blog','일반 출금 경로 밖에서 거래를 만들 수 있었다고 설명'],
   ['o1','핫월렛 자산 이동','outcome',4,1,'bn26_blog','영향 약 63.4억 달러, 동결 약 28.5억 달러'],
   ['c1','재구축과 자격증명 폐기','control',4,0,'bn26_blog','지갑 시스템, 내부 AI 도구 재구축, 기기 교체, 토큰 폐기'],
   ['k1','귀속 주장','claim',4,2,'fbi26','FBI는 북한 책임(TraderTraitor로 지칭). 민간 회사도 같은 평가. Binance 본문은 귀속 미서술']],
  edges:[['a1','t1','시도','공식','bn26_blog'],['t1','m1','침투','공식','bn26_blog'],['t2','m1','실행됨','공식','bn26_blog'],['m1','m2','접근 경로','공식','bn26_blog'],['m2','m3','발견','공식','bn26_blog'],['m3','t3','사용됨','공식','bn26_blog'],['t3','m4','악용','공식','bn26_blog'],['m4','o1','이어짐','공식','bn26_blog'],['c1','m4','완화','공식','bn26_blog'],['a1','k1','귀속 평가','보도','fbi26'],['a1','t2','실행','공식','bn26_blog']]
 },
 ctx:[
  {id:'x1',claim:'침투 경로는 가짜 면접, 도구 교체, 내부 AI 도구 악용, 토큰 사용, 컨테이너 배포 순이다',nodes:['t1','t2','m2','m3','t3'],when:'Binance 글 기준 2026-11-03',src:'bn26_blog',lvl:'공식',grade:'중간',why:'회사 1차 서술이지만 독립 검증 전. 외부 검토를 약속한 상태',who:'보안 분석가'},
  {id:'x2',claim:'영향 약 63.4억 달러, 동결 약 28.5억 달러',nodes:['o1'],when:'Binance 글 기준 2026-11-03',src:'bn26_blog',lvl:'공식',grade:'중간',why:'대조 작업과 시세 변동 전 수치라고 회사가 밝힘',who:'재무 담당'},
  {id:'x3',claim:'공격 주체는 TraderTraitor(북한 연계)',nodes:['a1','k1'],when:'FBI 2026-10-31, Chainalysis 2026-10-30',src:'fbi26',lvl:'공식',grade:'높음',why:'정부 발표와 복수 민간 분석이 일치. 다만 Binance 본문은 귀속을 서술하지 않음',who:'위협 인텔 담당'},
  {id:'x4',claim:'공격 주체는 Lazarus Group',nodes:['a1'],when:'2026-10-30 보도',src:'sw26',lvl:'보도',grade:'낮음',why:'ZachXBT가 probable이라고 말한 것을 언론이 전함. TraderTraitor와의 관계는 이 자료로 확정할 수 없음',who:'위협 인텔 담당'},
  {id:'x5',claim:'지갑 개인 키가 유출되었다',nodes:['m4'],when:'2026-10-30 보도',src:'ct26',lvl:'보도',grade:'낮음',why:'Cointelegraph 라이브 보도는 임원이 키 유출 증거를 찾지 못했다고 말했다고 전함. 발췌만 봤고 원문 전체는 읽지 않음. 이 주장은 보류',who:'보안 분석가'}
 ],
 conflicts:{title:'같은 사건의 수치가 출처마다 다르다',head:['항목','출처와 값','관측 시점','왜 다른가'],rows:[
  ['피해 규모','Binance 약 63.4억 달러, Chainalysis 약 64억 달러, TRM 약 63.6억 달러','10/30~11/03','집계 범위, 체인, 시세 기준이 다를 수 있음(출처가 이유를 밝히지는 않음)'],
  ['동결액','Chainalysis 약 28억 달러(11/03 11:30 ET), Binance 약 28.5억 달러','11/03','동결 후 대조 작업 중이라고 Binance가 밝힘'],
  ['시작 시각','Binance 핫월렛 전송 20:05 UTC, Chainalysis 오후 4:20 ET(=20:20 UTC), TRM 오후 4:05 ET(=20:05 UTC)','10/29','각 출처가 기준으로 잡은 사건이 다름. 시각을 합치려면 출처 정의를 먼저 확인']]},
 align:null
},
{id:'bn19',title:'Binance 2019-05-07 사건: API 키와 2FA 코드 유출',date:'2019-05-07',stack:'일반',kind:'사건',
 summary:'피싱, 바이러스 등으로 얻은 사용자 API 키와 2FA 코드로 BTC 핫월렛에서 한 번에 7,000 BTC가 나간 사건. 2026 사건과 다른 사건이며, 공지 페이지에 2026 안내가 덧붙어 있어 혼동하기 쉽습니다.',
 facts:[
  ['2019-05-07 17:15:24 UTC에 대규모 보안 침해를 발견했다고 공지','bn19_ann','회사 주장'],
  ['다수의 사용자 API 키, 2FA 코드와 다른 정보가 유출. 수법은 피싱, 바이러스 등 다양하며 전체 방법은 조사 중이라고 함','bn19_ann','회사 주장'],
  ['7,000 BTC가 한 번의 거래로 인출. 영향은 BTC 핫월렛에만 있었고 전체 BTC 보유의 약 2%','bn19_ann','회사 주장'],
  ['여러 독립 계정을 이용해 기존 보안 점검을 통과하는 구조로 거래를 만들었고, 실행 전에 막지 못했다고 인정','bn19_ann','회사 주장'],
  ['SAFU 기금으로 전액 보전, 사용자 자금 영향 없음','bn19_ann','회사 주장'],
  ['이 공지 페이지는 2026-10-30에 2026년 10월 사건 안내 문구가 갱신으로 덧붙음. 두 사건을 섞지 말 것','bn19_ann','회사 주장']
 ],
 timeline:[['2019-05-07 17:15 UTC','침해 발견, 7,000 BTC 단일 출금','bn19_ann'],['직후','출금 중단, SAFU 보전 발표','bn19_ann'],['2026-10-30','공지에 2026 사건 안내가 덧붙음','bn19_ann']],
 attack:[['T1566','Phishing','공지가 피싱을 수법 중 하나로 언급','attack_t1566'],['T1078','Valid Accounts','유출된 API 키와 2FA 코드로 정상 계정처럼 접근한 것으로 보임(내 해석)','attack_t1078']],
 attackNote:'공지가 "다양한 수법"이라고만 말하므로 정확한 단계 분류는 불가능합니다. 위 매핑은 서술 일부에 대한 교육용 해석입니다.',
 cwe:[],
 controls:[['계정군','여러 계정이 같은 기기, 키, 시간대로 묶이면 합산해서 본다(아래 실습)'],['API 키','출금 권한 키는 IP 제한과 한도를 둔다'],['2FA','피싱에 약한 코드 방식 대신 FIDO2 같은 방식을 쓴다'],['핫월렛','핫월렛 보유 비율을 낮추고 단일 거래 한도를 둔다'],['지연','대액 출금은 지연과 추가 승인을 둔다']],
 jev:[[WF.sec,'여러 계정에서 온 출금이 같은 공격으로 보이는지']],
 biz:'보안 제품 가설 예시: 계정 단위가 아니라 기기·키 군집 단위로 출금 위험을 합산해 보여 주는 도구. 수요와 가격은 확인하지 않았습니다.',
 caveats:['"여러 독립 계정"이라는 표현은 회사 공지의 서술입니다. 계정 수나 군집 규칙은 공개되지 않았습니다.','실습의 숫자는 모두 가상 예시입니다.'],
 practice:{title:'계정군 합산 출금 점검',min:15,steps:['출금 기록을 기기 군집별로 묶는다','군집 합계가 핫월렛 한도 비율을 넘는지 본다','넘으면 개별 거래가 정상이어도 보류한다'],
  code:{lang:'js',run:'node cluster.js',code:"const hot = 1000;            // 가상: 핫월렛 잔액\nconst limitRate = 0.1;       // 가상: 군집 합계 한도 10%\nconst tx = [\n  { acct: 'a1', cluster: 'dev-x', amt: 40 },\n  { acct: 'a2', cluster: 'dev-x', amt: 45 },\n  { acct: 'a3', cluster: 'dev-x', amt: 30 },\n  { acct: 'b1', cluster: 'dev-y', amt: 20 },\n];\nconst sum = {};\nfor (const t of tx) sum[t.cluster] = (sum[t.cluster] || 0) + t.amt;\nfor (const c of Object.keys(sum)) {\n  const over = sum[c] > hot * limitRate;\n  console.log(c + ': 합계 ' + sum[c] + (over ? ' > 한도 ' + hot * limitRate + ' -> 보류' : ' 정상'));\n}",expect:'dev-x: 합계 115 > 한도 100 -> 보류\ndev-y: 합계 20 정상',verified:'미실행'}},
 graph:{
  nodes:[['a1','공격자(미확인)','actor',0,1,'bn19_ann','공지는 공격자를 특정하지 않았습니다.'],
   ['t1','피싱·바이러스 등','technique',1,0,'bn19_ann','공지가 말한 수법. 전체 방법은 조사 중'],
   ['k1','사용자 API 키','credential',2,0,'bn19_ann','다량 유출'],
   ['k2','2FA 코드','credential',2,1,'bn19_ann','다량 유출'],
   ['t2','여러 독립 계정으로 거래 구성','technique',1,2,'bn19_ann','기존 점검을 통과하도록 구성'],
   ['m1','BTC 핫월렛','asset',3,1,'bn19_ann','전체 BTC의 약 2%'],
   ['o1','7,000 BTC 단일 출금','outcome',4,1,'bn19_ann','한 번의 거래'],
   ['c1','SAFU 기금 보전','control',4,0,'bn19_ann','사용자 자금 영향 없음(회사 주장)']],
  edges:[['a1','t1','사용','공식','bn19_ann'],['t1','k1','탈취','공식','bn19_ann'],['t1','k2','탈취','공식','bn19_ann'],['k1','t2','사용됨','내 해석','bn19_ann'],['k2','t2','사용됨','내 해석','bn19_ann'],['t2','m1','출금','공식','bn19_ann'],['m1','o1','이어짐','공식','bn19_ann'],['c1','o1','보전','공식','bn19_ann']]
 },
 ctx:[
  {id:'y1',claim:'핫월렛은 전체 BTC의 약 2%였고 영향은 거기에 한정되었다',nodes:['m1'],when:'2019-05-07 공지',src:'bn19_ann',lvl:'공식',grade:'중간',why:'회사 1차 서술. 당시 독립 검증은 이 자료에서 확인하지 않음',who:'재무 담당'},
  {id:'y2',claim:'API 키와 2FA 코드가 정상 계정처럼 쓰였다',nodes:['k1','k2','t2'],when:'2019-05-07 공지',src:'bn19_ann',lvl:'내 해석',grade:'낮음',why:'공지의 "여러 독립 계정" 서술에서 추론한 것. 방법 전체는 공지에서 조사 중이라 함',who:'보안 분석가'},
  {id:'y3',claim:'이 공지는 2026 사건과 같은 사건이다',nodes:['a1'],when:'2026-10-30 갱신',src:'bn19_ann',lvl:'내 해석',grade:'낮음',why:'아니오. 갱신 문구는 별개 사건 안내이며 링크로만 연결됨. 병합하지 말 것',who:'큐레이터'}
 ],
 conflicts:null,align:null
},
{id:'php4577',title:'PHP CVE-2024-4577: Windows의 PHP-CGI 인자 주입',date:'2024-06-09',stack:'PHP',kind:'취약점',
 summary:'Windows에서 Apache와 PHP-CGI를 쓰고 특정 코드 페이지를 쓰는 환경에서, 문자 대체 동작 때문에 입력이 PHP 옵션으로 해석될 수 있었던 취약점. 수정 버전이 있으며 PHP Group이 CNA입니다. 이 자료는 공격 방법을 다루지 않고, 영향 판단과 대응만 다룹니다.',
 facts:[
  ['영향: PHP 8.1.29 미만 8.1.x, 8.2.20 미만 8.2.x, 8.3.8 미만 8.3.x. 조건은 Apache와 PHP-CGI, Windows, 특정 코드 페이지','cve4577','공식'],
  ['원인 요약: Windows가 "Best-Fit" 동작으로 명령줄 문자를 바꾸고, PHP CGI 모듈이 그 문자를 PHP 옵션으로 오해할 수 있음','cve4577','공식'],
  ['결과: 스크립트 소스 노출, 서버에서 임의 PHP 코드 실행 가능성','cve4577','공식'],
  ['수정 버전: 8.3.8, 8.2.20, 8.1.29. DEVCORE의 Orange Tsai가 제보','ghsa4577','공식'],
  ['CVE 레코드 게시 2024-06-09, 갱신 2024-06-21','cve4577','공식'],
  ['지원이 끝난 8.0 이하 버전의 영향은 이 자료에서 확인하지 못함. 나열된 버전만 영향이라고 단정하지 말 것','cve4577','내 해석']
 ],
 timeline:[['2024-06-09','CVE 레코드 게시','cve4577'],['2024-06-21','레코드 갱신','cve4577']],
 attack:[['T1190','Exploit Public-Facing Application','인터넷에 노출된 웹 서버의 취약점으로 최초 침투(교육용 매핑)','attack_t1190']],
 attackNote:'CVE 레코드에는 CWE가 1건 붙어 있으나 어느 항목인지 이 자료에서 확인하지 못했습니다. 그래서 CWE는 적지 않았습니다.',
 cwe:[],
 controls:[['패치','8.1.29, 8.2.20, 8.3.8 이상으로 올린다'],['구성','PHP-CGI 방식을 쓰고 있는지부터 점검한다(자산 목록)'],['노출','관리용 서버를 인터넷에 직접 열지 않는다'],['지원','지원이 끝난 PHP 버전을 쓰는 서버를 목록으로 만들어 이전 계획을 세운다'],['탐지','웹 서버 로그에서 비정상 쿼리 문자열을 본다']],
 jev:[[WF.sec,'취약점 경보가 우리 자산에 해당하는지, 즉시 조치가 필요한지']],
 biz:'기획 관점: 취약점 공지를 내 자산 목록과 대조해 "해당 없음, 해당, 확인 필요"로 나눠 주는 기능. 해당 여부 판단은 코드 페이지 같은 구성 정보까지 필요해 자동화 한계가 있음.',
 caveats:['이 사건은 침해 사례가 아니라 취약점 공지입니다. 실제 악용 여부는 이 자료에서 다루지 않았습니다.','영향 판단은 버전 하나로 끝나지 않고 CGI 사용 여부와 코드 페이지가 필요합니다.'],
 practice:{title:'PHP 버전이 수정 버전인지 판단',min:10,steps:['서버에서 php -v로 버전을 읽는다','8.1, 8.2, 8.3 계열별 수정 버전과 비교한다','목록 밖 버전은 "별도 확인 필요"로 둔다'],
  code:{lang:'js',run:'node phpver.js',code:"const fixed = { '8.1': 29, '8.2': 20, '8.3': 8 };\nfunction judge(v) {\n  const m = /^(\\d+)\\.(\\d+)\\.(\\d+)/.exec(v);\n  if (!m) return v + ': 형식 오류';\n  const key = m[1] + '.' + m[2];\n  if (!(key in fixed)) return v + ': 공지 목록 밖 (지원 종료 여부 별도 확인)';\n  return v + ': ' + (Number(m[3]) >= fixed[key] ? '수정 버전 이상' : '영향 가능 (CGI, Windows 조건 확인)');\n}\n['8.1.28', '8.1.29', '8.2.19', '8.3.8', '7.4.33', 'x'].forEach((v) => console.log(judge(v)));",expect:'8.1.28: 영향 가능 (CGI, Windows 조건 확인)\n8.1.29: 수정 버전 이상\n8.2.19: 영향 가능 (CGI, Windows 조건 확인)\n8.3.8: 수정 버전 이상\n7.4.33: 공지 목록 밖 (지원 종료 여부 별도 확인)\nx: 형식 오류',verified:'미실행'}},
 graph:{
  nodes:[['v1','CVE-2024-4577','vuln',0,1,'cve4577','2024-06-09 게시'],
   ['m1','PHP-CGI(Windows, Apache)','asset',1,0,'cve4577','영향 조건'],
   ['m2','특정 코드 페이지','asset',1,2,'cve4577','Best-Fit 문자 대체가 일어나는 구성'],
   ['w1','명령줄 문자 대체','weakness',2,1,'cve4577','입력이 PHP 옵션으로 해석될 수 있음'],
   ['o1','소스 노출·코드 실행 가능성','outcome',3,1,'cve4577','CVE 설명'],
   ['c1','8.1.29, 8.2.20, 8.3.8 수정','control',3,0,'ghsa4577','수정 버전'],
   ['p1','제보: DEVCORE Orange Tsai','actor',0,0,'ghsa4577','권고에 서술']],
  edges:[['p1','v1','제보','공식','ghsa4577'],['v1','m1','영향','공식','cve4577'],['v1','m2','조건','공식','cve4577'],['m1','w1','발생','공식','cve4577'],['m2','w1','발생','공식','cve4577'],['w1','o1','이어짐','공식','cve4577'],['c1','v1','수정','공식','ghsa4577']]
 },
 ctx:[
  {id:'z1',claim:'8.1.29, 8.2.20, 8.3.8 이상이면 이 취약점의 영향이 없다',nodes:['c1'],when:'CVE 레코드 2024-06-21 갱신',src:'cve4577',lvl:'공식',grade:'높음',why:'공식 레코드와 권고가 같은 버전을 제시',who:'서버 담당'},
  {id:'z2',claim:'8.0 이하 지원 종료 버전은 영향이 없다',nodes:['v1'],when:'확인 불가',src:'cve4577',lvl:'내 해석',grade:'낮음',why:'레코드는 8.1~8.3만 나열. 나열이 없다는 것이 영향 없음을 뜻하지 않음. 별도 확인 필요',who:'서버 담당'}
 ],
 conflicts:null,align:null
},
{id:'phpunser',title:'PHP unserialize(): 신뢰할 수 없는 입력 역직렬화',date:'일반 약점',stack:'PHP',kind:'약점',
 summary:'외부에서 온 문자열을 unserialize()에 그대로 넣으면 객체가 만들어지고 자동 로딩이 일어나 의도하지 않은 코드가 실행될 수 있다는 약점(CWE-502). 이 자료는 안전한 대체 방법만 보여 줍니다.',
 facts:[
  ['공식 매뉴얼 경고: allowed_classes 값과 상관없이 신뢰할 수 없는 사용자 입력을 unserialize()에 넣지 말 것','php_unser','공식'],
  ['이유: 객체 생성과 자동 로딩으로 코드가 로드되고 실행될 수 있음','php_unser','공식'],
  ['대안: 데이터 교환에는 JSON(json_decode, json_encode)을 쓴다','php_unser','공식'],
  ['꼭 필요하면 외부에 저장된 직렬화 데이터는 hash_hmac()으로 검증','php_unser','공식'],
  ['allowed_classes에 false를 주면 객체를 만들지 않음. 생략하면 true와 같음','php_unser','공식'],
  ['max_depth 기본값 4096, 0으로 끄면 제한 없음','php_unser','공식'],
  ['분류: CWE-502 Deserialization of Untrusted Data','cwe502','공식']
 ],
 timeline:[],
 attack:[['T1190','Exploit Public-Facing Application','웹 입력을 통한 최초 침투 경로 중 하나(교육용 매핑)','attack_t1190']],
 attackNote:'약점은 사건이 아니라서 ATT&CK 매핑은 노출 상황에서의 일반적 연결일 뿐입니다.',
 cwe:[['CWE-502','Deserialization of Untrusted Data','cwe502']],
 controls:[['형식','외부 입력은 JSON으로 받고 구조와 형을 검사한다'],['제한','unserialize를 꼭 써야 하면 allowed_classes를 false 또는 최소 목록으로 둔다'],['무결성','저장한 직렬화 값은 서명(hash_hmac)을 검증한 뒤에만 읽는다'],['검색','코드베이스에서 unserialize 호출 위치를 목록으로 만든다'],['정적 분석','입력이 unserialize로 흘러가는 경로를 검사 도구로 찾는다']],
 jev:[[WF.sec,'코드 점검 결과가 실제 위험인지, 오탐인지']],
 biz:'기획 관점: 코드 점검 결과 중 외부 입력에서 직렬화 호출까지 이어지는 것만 우선순위로 올리는 필터. 정확도는 직접 측정해야 합니다.',
 caveats:['이 자료에는 공격용 직렬화 문자열을 넣지 않았습니다.','PHP가 이 PC에 설치되어 있지 않아 PHP 코드는 실행해 보지 않았습니다.'],
 practice:{title:'unserialize를 JSON 검증으로 바꾸기',min:10,steps:['unserialize 호출을 찾는다','입력 형식을 JSON으로 바꾼다','필수 필드와 형을 검사하고 오류는 400으로 응답한다'],
  code:{lang:'php',run:'php safe.php',code:"<?php\n$raw = $_POST['data'] ?? '{}';\n// 나쁜 예: $obj = unserialize($raw);\ntry {\n  $data = json_decode($raw, true, 8, JSON_THROW_ON_ERROR);\n} catch (JsonException $e) {\n  http_response_code(400);\n  exit('bad input');\n}\nif (!is_array($data) || !isset($data['name']) || !is_string($data['name'])) {\n  http_response_code(400);\n  exit('bad input');\n}\necho htmlspecialchars($data['name'], ENT_QUOTES, 'UTF-8');",expect:'name이 문자열인 JSON만 받아서 출력. 그 외는 400',verified:'미검증 (이 PC에 PHP가 없어 실행하지 않음)'}},
 graph:{
  nodes:[['w1','CWE-502 역직렬화','weakness',0,1,'cwe502','신뢰할 수 없는 데이터를 객체로 복원'],
   ['m1','unserialize() 호출','asset',1,1,'php_unser','외부 입력이 닿는 위치'],
   ['m2','자동 로딩·객체 생성','asset',2,1,'php_unser','코드 로드와 실행 경로'],
   ['o1','의도하지 않은 코드 실행','outcome',3,1,'php_unser','매뉴얼 경고'],
   ['c1','json_decode','control',2,0,'php_unser','안전한 데이터 교환'],
   ['c2','allowed_classes=false','control',2,2,'php_unser','객체 생성 금지'],
   ['c3','hash_hmac 검증','control',3,0,'php_unser','저장된 데이터 무결성']],
  edges:[['w1','m1','발생 위치','공식','cwe502'],['m1','m2','유발','공식','php_unser'],['m2','o1','이어짐','공식','php_unser'],['c1','m1','대체','공식','php_unser'],['c2','m2','제한','공식','php_unser'],['c3','m1','검증','공식','php_unser']]
 },
 ctx:[
  {id:'u1',claim:'allowed_classes를 설정하면 unserialize를 입력에 써도 안전하다',nodes:['c2','m1'],when:'매뉴얼 현재 버전',src:'php_unser',lvl:'공식',grade:'높음',why:'아니오. 매뉴얼은 allowed_classes 값과 상관없이 신뢰할 수 없는 입력을 넣지 말라고 경고. 이 주장은 거절',who:'개발 리더'}
 ],
 conflicts:null,align:null
},
{id:'npm25',title:'npm 2025-09: 메인테이너 계정 피싱과 패키지 오염',date:'2025-09-08',stack:'Node.js',kind:'사건',
 summary:'패키지 메인테이너가 가짜 2FA 재설정 메일에 당해 계정을 빼앗기고, chalk와 debug 등 인기 패키지의 악성 버전이 약 2시간 동안 올라갔던 사건. 목적은 브라우저에서 암호화폐 지갑 거래 주소를 바꿔치기하는 것으로 분석되었습니다.',
 facts:[
  ['2025-09-08 오전 9시(EST) 무렵 메인테이너 Qix의 npm 계정이 사회공학으로 탈취됨','wiz25','보안회사 분석'],
  ['가짜 npmjs.help 도메인에서 온 "2FA 갱신" 메일이 입구. 메인테이너가 직접 피싱당했다고 확인','socket25','보안회사 분석'],
  ['악성 버전 예: chalk@5.6.1, debug@4.4.2 등 20개 안팎의 패키지(출처마다 목록이 다름)','snyk25','보안회사 분석'],
  ['악성 버전은 약 2시간 노출. 이후 npm이 내림','chalk656','메인테이너'],
  ['목적: 브라우저의 지갑 거래·승인을 공격자 주소로 바꿔치기. 다른 데이터 탈취는 확인되지 않았다고 서술','snyk25','보안회사 분석'],
  ['영향 패키지의 주간 다운로드 합계가 20억 이상이라는 보도(합계 방식은 확인하지 못함)','sa25','보도'],
  ['Wiz 텔레메트리: 환경의 약 99%에 해당 패키지가 있었으나 악성 버전이 있던 환경은 약 10%','wiz25','보안회사 분석']
 ],
 timeline:[['2025-09-08 오전 9시 EST 무렵','계정 탈취','wiz25'],['약 2시간 뒤','메인테이너가 침해 인지, 악성 버전 제거 시작','wiz25'],['2025-09-08 21:59 CEST','npm이 악성 버전을 최종 삭제했다고 메인테이너가 기록','chalk656']],
 attack:[['T1566','Phishing','가짜 2FA 갱신 메일','attack_t1566'],['T1078','Valid Accounts','탈취한 메인테이너 계정으로 정상 게시','attack_t1078'],['T1195','Supply Chain Compromise','의존성 패키지를 통한 배포(하위 T1195.001)','attack_t1195']],
 attackNote:'매핑은 보안 회사 글의 서술을 보고 붙인 교육용 해석입니다.',
 cwe:[],
 controls:[['고정','lockfile로 버전을 고정하고 CI에서는 npm ci로 설치한다'],['대기','새로 올라온 버전은 일정 시간 지난 뒤 채택한다(내 권고)'],['2FA','메인테이너 계정은 피싱에 강한 FIDO2 방식을 쓴다'],['메일','보안 알림 메일의 링크를 누르지 않고 직접 사이트로 들어간다'],['탐지','의존성 목록에서 이번 사건 버전이 있는지 검색한다'],['범위','민감 키와 지갑 연동이 있는 빌드와 일반 빌드를 분리한다']],
 jev:[[WF.sec,'의존성 알림이 우리 프로젝트에 해당하는지'],[WF.trace,'빌드 로그에서 의심 버전이 설치되었는지']],
 biz:'기획 관점: 새 버전 숙성 대기와 의존성 변경 알림을 팀 정책으로 묶는 도구. 비용과 시장은 확인하지 않았습니다.',
 caveats:['패키지 목록과 다운로드 합계는 출처마다 다릅니다. 이 자료는 합치지 않고 표기했습니다.','Bybit 사건 관련 서술은 이 자료에서 확인하지 못해 넣지 않았습니다.'],
 practice:{title:'package.json의 고정되지 않은 버전 찾기',min:10,steps:['dependencies를 읽는다','^, ~, *, latest, x 표기를 찾는다','고정 버전으로 바꾸고 lockfile을 커밋한다'],
  code:{lang:'js',run:'node pin-check.js',code:"const pkg = {\n  dependencies: { chalk: '^5.6.0', debug: '4.3.7', ms: '~2.1.3', left: '*', right: 'latest' },\n};\nconst loose = (v) => /^[\\^~]/.test(v) || v === '*' || v === 'latest' || /x/i.test(v);\nfor (const [name, ver] of Object.entries(pkg.dependencies)) {\n  console.log(name + '@' + ver + ': ' + (loose(ver) ? '범위 허용 (고정 권장)' : '고정'));\n}",expect:'chalk@^5.6.0: 범위 허용 (고정 권장)\ndebug@4.3.7: 고정\nms@~2.1.3: 범위 허용 (고정 권장)\nleft@*: 범위 허용 (고정 권장)\nright@latest: 범위 허용 (고정 권장)',verified:'미실행'}},
 graph:{
  nodes:[['a1','공격자(미확인)','actor',0,1,'socket25','이 자료에서는 귀속을 확인하지 못함'],
   ['t1','가짜 2FA 갱신 메일','technique',1,0,'socket25','npmjs.help 도메인'],
   ['k1','메인테이너 npm 계정','credential',2,0,'socket25','탈취됨'],
   ['t2','악성 버전 게시','technique',1,1,'wiz25','chalk@5.6.1, debug@4.4.2 등'],
   ['m1','인기 패키지 20개 안팎','asset',2,1,'sa25','주간 다운로드 합계 20억 이상(보도)'],
   ['m2','사용자 브라우저의 지갑 거래','asset',3,1,'snyk25','주소 바꿔치기 목적'],
   ['o1','거래 주소 바뀜 위험','outcome',4,1,'snyk25','실제 피해액은 이 자료에서 확인하지 못함'],
   ['c1','약 2시간 뒤 삭제','control',3,0,'chalk656','npm이 내림']],
  edges:[['a1','t1','시도','공식','socket25'],['t1','k1','탈취','공식','socket25'],['k1','t2','권한','공식','wiz25'],['t2','m1','오염','공식','wiz25'],['m1','m2','실행됨','공식','snyk25'],['m2','o1','이어짐','공식','snyk25'],['c1','m1','제거','공식','chalk656']]
 },
 ctx:[
  {id:'n1',claim:'악성 버전은 약 2시간 노출되었다',nodes:['c1','t2'],when:'2025-09-08 기록',src:'chalk656',lvl:'공식',grade:'중간',why:'메인테이너 기록과 Wiz 분석이 같은 규모를 제시. 정확한 분 단위는 출처마다 다를 수 있음',who:'보안 분석가'},
  {id:'n2',claim:'영향 패키지 주간 다운로드 합계가 20억 이상이다',nodes:['m1'],when:'2025-09-09 보도',src:'sa25',lvl:'보도',grade:'낮음',why:'언론이 합계를 제시했으나 합산 방식과 중복 처리 여부를 확인하지 못함',who:'큐레이터'},
  {id:'n3',claim:'거래 주소 바꿔치기가 목적이다',nodes:['m2','o1'],when:'2025-09-09',src:'snyk25',lvl:'제3자',grade:'중간',why:'Snyk와 Wiz가 같은 목적을 서술',who:'보안 분석가'}
 ],
 conflicts:null,align:null
},
{id:'proto',title:'Node.js 프로토타입 오염 (CWE-1321)',date:'일반 약점',stack:'Node.js',kind:'약점',
 summary:'외부 입력으로 객체 속성을 설정하거나 객체를 재귀 병합할 때, 모든 객체가 공유하는 프로토타입을 건드릴 수 있게 되는 약점. 이 자료는 취약한 병합과 안전한 병합을 나란히 보여 줍니다.',
 facts:[
  ['설명: 상위 구성요소가 지정한 속성으로 객체를 초기화·갱신하면서 객체 프로토타입의 변경을 제대로 통제하지 않는 약점','cwe1321','공식'],
  ['흔한 이름은 Prototype Pollution. 주로 __proto__, constructor, prototype 속성을 통해 접근','cwe1321','공식'],
  ['결과: 모든 객체에 속성이 생기거나 중요한 속성이 바뀌어 읽기, 수정, 서비스 중단이 일어날 수 있음','cwe1321','공식'],
  ['완화: 프로토타입 동결, __proto__ 같은 키 차단, Object.create(null) 객체 사용, Map 사용(효과는 각각 높음 또는 중간)','cwe1321','공식'],
  ['스키마 검증은 효과가 제한적이라고 평가됨','cwe1321','공식'],
  ['관측된 예: CVE-2018-3721, CVE-2019-10744, CVE-2019-11358, CVE-2020-8203','cwe1321','공식'],
  ['객체를 재귀 병합하거나 사용자 입력으로 속성을 정할 때 자주 생김','cwe1321','공식']
 ],
 timeline:[],
 attack:[['T1190','Exploit Public-Facing Application','웹 입력 경로로 약점이 노출될 때(교육용 매핑)','attack_t1190']],
 attackNote:'약점은 사건이 아니라서 ATT&CK 매핑은 노출 상황에서의 일반적 연결일 뿐입니다.',
 cwe:[['CWE-1321','Improperly Controlled Modification of Object Prototype Attributes','cwe1321']],
 controls:[['키 차단','병합 함수에서 __proto__, constructor, prototype 키를 거절한다'],['구조','신뢰할 수 없는 데이터는 Object.create(null)이나 Map으로 담는다'],['동결','가능하면 시작 시 Object.freeze(Object.prototype)를 쓴다(라이브러리에는 권장되지 않음)'],['의존성','병합 라이브러리의 알려진 취약 버전을 점검한다'],['정적 분석','입력이 병합 함수로 흐르는 경로를 검사한다']],
 jev:[[WF.sec,'코드 점검 결과가 실제 위험인지, 오탐인지']],
 biz:'기획 관점: 라이브러리 병합 함수의 취약 여부를 의존성 목록과 연결해 알려 주는 기능. 정확도와 오탐률은 직접 측정해야 합니다.',
 caveats:['아래 실습은 이 프로세스 안에서만 일어나는 장난감 예제이며 외부 시스템을 대상으로 하지 않습니다.','CWE는 완화를 검증하지 않으므로 실제 라이브러리에 적용하기 전 시험이 필요합니다.'],
 practice:{title:'취약한 병합과 안전한 병합 비교',min:15,steps:['취약한 병합 함수에 JSON 입력을 넣고 새 객체에 속성이 생기는지 본다','키를 차단하는 병합으로 같은 입력을 처리한다','Object.create(null)로 받는 방법도 비교한다'],
  code:{lang:'js',run:'node proto.js',code:"function mergeBad(t, s) {\n  for (const k of Object.keys(s)) {\n    if (s[k] && typeof s[k] === 'object') { t[k] = t[k] || {}; mergeBad(t[k], s[k]); }\n    else t[k] = s[k];\n  }\n  return t;\n}\nfunction mergeSafe(t, s) {\n  for (const k of Object.keys(s)) {\n    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;\n    if (s[k] && typeof s[k] === 'object') { t[k] = t[k] || {}; mergeSafe(t[k], s[k]); }\n    else t[k] = s[k];\n  }\n  return t;\n}\nconst input = JSON.parse('{\"__proto__\": {\"flag\": true}}');\nmergeSafe({}, input);\nconsole.log('안전한 병합 뒤 새 객체의 flag: ' + ({}).flag);\nmergeBad({}, input);\nconsole.log('취약한 병합 뒤 새 객체의 flag: ' + ({}).flag);\ndelete Object.prototype.flag;",expect:'안전한 병합 뒤 새 객체의 flag: undefined\n취약한 병합 뒤 새 객체의 flag: true',verified:'미실행'}},
 graph:{
  nodes:[['w1','CWE-1321','weakness',0,1,'cwe1321','Prototype Pollution'],
   ['m1','재귀 병합·경로 설정 함수','asset',1,1,'cwe1321','입력으로 속성을 정하는 코드'],
   ['k1','__proto__ 등 특수 키','credential',1,0,'cwe1321','프로토타입에 닿는 속성'],
   ['m2','Object.prototype','asset',2,1,'cwe1321','모든 객체가 공유'],
   ['o1','모든 객체에 속성 생김','outcome',3,1,'cwe1321','읽기·수정·중단'],
   ['c1','키 차단','control',2,0,'cwe1321','효과 높음'],
   ['c2','Object.create(null) 또는 Map','control',2,2,'cwe1321','효과 높음 또는 중간'],
   ['c3','Object.freeze','control',3,0,'cwe1321','효과 높음, 라이브러리에는 비권장']],
  edges:[['w1','m1','발생 위치','공식','cwe1321'],['k1','m1','입력됨','공식','cwe1321'],['m1','m2','변경','공식','cwe1321'],['m2','o1','이어짐','공식','cwe1321'],['c1','m1','차단','공식','cwe1321'],['c2','m2','회피','공식','cwe1321'],['c3','m2','동결','공식','cwe1321']]
 },
 ctx:[
  {id:'p1',claim:'스키마 검증만으로 프로토타입 오염을 막을 수 있다',nodes:['m1'],when:'CWE 5.0',src:'cwe1321',lvl:'공식',grade:'높음',why:'아니오. CWE는 스키마 검증의 효과를 제한적이라고 평가. 이 주장은 거절',who:'개발 리더'}
 ],
 conflicts:null,align:null
}
];

const align={
 note:'같은 대상을 가리키는 이름인지 판단하는 규칙의 장난감 예제입니다. 자동으로 합치지 않고, 사람(큐레이터)이 승인해야 합칩니다.',
 groups:[
  {key:'Binance',names:['Binance','바이낸스','binance.com'],verdict:'같은 회사로 합칠 수 있음. 단 2019 사건과 2026 사건은 별개 사건 노드로 둔다'},
  {key:'TraderTraitor',names:['TraderTraitor','트레이더트레이터'],verdict:'같은 이름의 표기 차이. FBI와 민간 회사가 이 이름을 씀'},
  {key:'Lazarus 관계',relatesTo:'TraderTraitor',names:['Lazarus Group','라자루스'],verdict:'TraderTraitor와 같은 대상인지 이 자료로 확정할 수 없음. 병합하지 않고 "관련 가능" 관계로 둔다'},
  {key:'PHP',names:['PHP','php'],verdict:'PHP 언어 이름의 표기 차이'},
  {key:'PHP-CGI',relatesTo:'PHP',names:['PHP-CGI','php-cgi'],verdict:'PHP를 실행하는 방식 하나이며 언어 PHP와 합치지 않고 관계(실행 방식)로 둔다'}
 ]
};

const tracks={
 intro:'보안 사건과 취약점을 두 종류의 그래프로 정리하는 연습입니다. 지식그래프는 "무엇이 무엇과 어떤 관계인가"를, 컨텍스트그래프는 "누가 언제 무슨 근거로 그렇게 판단했는가"를 담습니다.',
 kgRule:'지식그래프에는 출처가 있는 엔티티와 관계만 넣습니다. 확인하지 못한 것은 노드로 만들지 않고 주장(claim)으로 분리합니다.',
 cgRule:'컨텍스트그래프에는 판단의 출처 수준, 관측 시점, 근거, 담당 역할, 승인 상태를 붙입니다. 서로 다른 값은 지우지 않고 모두 남깁니다.',
 jevNote:'Jev 쿡북의 엔티티 정렬·모순 처리 지침은 이 자료에서 읽지 않았습니다. 아래 정렬 도구와 승인 흐름은 이 앱이 설명용으로 만든 규칙이며 Jev의 공식 방식이 아닙니다.'
};

/* 실습 코드는 실제로 실행해 expect와 같은지 확인한 것만 실행 확인으로 표기한다 */
import vm from 'node:vm';
let verifiedN=0;
for(const c of cases){const code=c.practice&&c.practice.code;if(!code||code.lang!=='js')continue;
 const lines=[];const sb={console:{log:(...a)=>lines.push(a.join(' '))},require:(n)=>{if(n==='crypto')return nodeCrypto;throw new Error('not allowed '+n);}};
 vm.runInNewContext(code.code,sb,{timeout:2000});
 const got=lines.join('\n');
 if(got!==code.expect)throw new Error(c.id+' 실행 결과가 expect와 다름:\n'+got+'\n---\n'+code.expect);
 code.verified='Node로 실행 확인 (2026-11-14, 이 앱 제작 환경 Node '+process.version+')';verifiedN++;}
console.log('verified js practice',verifiedN);

const out={version:1,builtAt:'2026-11-14',sources,cases,align,tracks,
 d3fend:{src:'d3fend',note:'MITRE D3FEND는 방어 기법을 harden, detect, isolate, deceive, evict 범주로 정리한 지식그래프입니다. 이 앱의 "방어 통제" 목록은 D3FEND 항목이 아니라 내 정리이며, 대응 관계를 확인하지 않았습니다.'}};
await fs.writeFile(path.join(here,'jev-cases.json'),JSON.stringify(out,null,1));
console.log('cases',cases.length,'sources',Object.keys(sources).length);
