# AItutor21 AI교육 스튜디오 (Claude Code 작업 안내)

한국어로 답하고, 이모지와 em dash(—)는 쓰지 않는다. 답변은 제목으로 시작한다.

## 무엇인가

로컬 Node 앱이다. 외부 npm 패키지가 없다(Node 20 이상). 해외 인기글 조사 → 내 스레드 글 분석 → 스레드 글 1개 자동 초안, 그리고 JEV 공모전 준비 화면과 Jev 판정 호출로 구성된다.
서버는 기본으로 `127.0.0.1:18767`에만 연다.

## 실행

```
node server.mjs            # http://127.0.0.1:18767/
```

Windows는 `start-server.cmd`. 포트는 `PORT`, 데이터 폴더는 `OFFICE_DATA_ROOT`로 바꾼다(시험이 이 값을 쓴다).

## 외부에서 접속 (Claude Code 자체에는 주소 공유 기능이 없다)

서버는 127.0.0.1에만 열려 있으므로 터널 프로그램이 이 PC 안에서 연결한다. **반드시 비밀번호를 먼저 켠다.**

```
powershell -File start-external.ps1      # 비밀번호를 물어보고 OFFICE_PASSWORD를 설정해 서버를 켠다
```

- `OFFICE_PASSWORD` 설정 시: 모든 요청에 비밀번호(HTTP Basic, 아이디는 아무거나) 필요, 터널 주소 Host 허용, 10회 실패 시 1분 잠금.
- `OFFICE_READONLY=1`: GET만 허용(조사 실행, 번역, Jev 호출, 키 저장 모두 막힘). 남에게 보여 주기만 할 때 권장.
- 터널 예: VS Code 터미널 옆 "포트" 탭에서 18767 포워딩(가시성은 Private 권장, 로그인한 본인만), 또는 `cloudflared tunnel --url http://127.0.0.1:18767`, 또는 Tailscale.
- 비밀번호 없이 `0.0.0.0` 등으로 바꾸거나 포트 포워딩으로 공개하지 않는다.

## 소스 구조

- 서버: `server.mjs`(진입점), `jobs.mjs`(조사·원문 읽기 작업), `jev-client.mjs`(Jev 호출, TypeSafe 또는 OpenRouter), `writer.mjs`(글쓰기 AI 호출, OpenRouter 채팅 API, 기본 모델 `anthropic/claude-sonnet-5.5`, `OFFICE_WRITER_MODEL`로 변경), `translate.mjs`, `apply-research.mjs`·`apply-mine.mjs`(글·수치 반영 도구), `workbench-api.mjs`, `follower-api.mjs`(팔로워 성장 저장·마이그레이션), `meetings.mjs`, `build-share.mjs`, `sync-interactions.mjs`, `validate-state.mjs`
- 화면 모듈(브라우저 JS): `global-ui.js`, `mine-analysis.js`, `mine-cause-ui.js`, `steps-ui.js`, `writing-start.js`, `adapt-write.js`, `plan-core.js`, `plan-ui.js`, `result-posts.js`, `translate-ui.js`, `lkd-ui.js`, `jev-*.js`, `arch-ui.js`, `sns-hub-ui.js`, `follower-core.js`·`follower-ui.js`(4. 팔로워 늘리기 분석), `sales-ui.js`(5. 유료 강의 판매), `verdict-ui.js`, `pipeline-ui.js`(핵심 5단계 화면 맨 위 실행 버튼: 실행 → 결과를 다음 단계로 넘기고 다음 화면으로 이동, 실패하면 멈춤, 기록은 브라우저 localStorage `pipe.v1`), `office-v2.js`, `decision-ui.js`, `analysis-ui.js`, `writing-ui.js`, `quality-ui.js`, `reference-ui.js`, `decision-engine.cjs`
- 데이터: `state.json`(운영 상태), `global-seeds.json`(글감), `roles.json`, `references.json`, `posting-paused.json`, `follower-growth.json`(팔로워 성장 관측값·분석 게시판, 비공개)
- 조립 결과: `index.html`. **직접 고치지 않는다.**

## 가장 중요한 규칙: 화면 파일을 고친 뒤 반드시 조립한다

1. 화면 모듈(`*-ui.js` 등)을 고친다.
2. `node sync-interactions.mjs` 를 실행하면 모듈이 `index.html`로 합쳐진다. 새 모듈이나 새 메뉴는 `sync-interactions.mjs`의 파일 목록과 메뉴 등록 블록, `office-v2.js`의 메뉴 그룹·아이콘에 추가한다.
3. 시험을 돌린다(아래).
4. 공유용 읽기 전용 HTML은 `node build-share.mjs`로 만든다. 결과는 `dist/AItutor21_AI교육_스튜디오.html`이고 개인정보 검사 `privacyAudit: passed`가 나와야 한다.

## 시험

`test-*.mjs`를 각각 `node test-xxx.mjs`로 실행한다. 출력의 `"passed": N`을 본다. 주요: `test.mjs` 12, `test-writing-routes.mjs` 8, `test-jobs.mjs` 21, `test-board.mjs` 10, `test-plan.mjs` 10, `test-adapt-write.mjs` 10, `test-mine.mjs` 12, `test-mine-cause.mjs` 8, `test-jev.mjs` 13, `test-jev-cases.mjs` 11, `test-jev-live.mjs` 10, `test-jev-or.mjs` 5, `test-jev-decide.mjs` 10, `test-auth.mjs` 9, `test-follower.mjs` 18, `test-writer.mjs` 5. `node validate-state.mjs`는 `"ok": true`여야 한다.
서버를 띄우는 시험은 `test-isolation.mjs`로 임시 폴더와 임의 포트에서 돌므로 운영 데이터를 건드리지 않는다.

## 데이터를 바꾸는 규칙

- `state.json`의 `posts`, `snapshots`, `mineUpdates`, `globalTopic`은 `apply-mine.mjs`, `apply-research.mjs`로만 바꾼다. 기존 글과 이력은 지우지 않는다. 바꾸기 전에 백업한다.
- 팔로워 성장 관측값과 분석 게시판 글은 `follower-growth.json`에 추가만 한다(화면의 저장 버튼 또는 `node follower-api.mjs migrate | add-observations <파일> | add-report <파일>`). 분석 보고서 자동 추가는 기본 OFF이며 사용자가 저장을 선택한 글만 넣는다. 미확인은 null, 확인된 0만 0으로 저장하고, 조회는 회, 조회한 사람과 팔로우는 명으로 쓴다. "팔로우 나누기 프로필 방문"을 전환율로 쓰지 않고, 업계 평균이나 성공 점수를 만들지 않는다.
- 핵심 메뉴는 5단계다: 1 해외 인기글 조사, 2 내 글 반응 분석, 3 팔로워 늘리기 분석, 4 스레드 자동화, 5 유료 강의 판매. 1·2·3의 결과는 모두 4로 모인다. 이 다섯 화면은 맨 위에 "질문, 결론, 그래서, 지금 할 일"(`verdict-ui.js`의 `pgCore`)만 짧게 보여 주고 나머지는 "첨부"로 접는다(`pgCollapse`, 계속 보여야 하는 카드는 `data-keep`).
- 4번의 "선택한 글로 글 작성"은 고른 글의 원문을 읽는다(`jobs.mjs`의 `readArticle`: 공개 https 주소만, 내부망 주소 차단, 앞부분 5문단). 버튼을 누르면 규칙으로 조립한 초안을 먼저 보여 주고, 이어서 프롬프트와 참고할 글을 글쓰기 AI(`POST /api/write`)에 보내 받은 글로 바꾼다. 사용자가 버튼을 누를 때만 호출하고 실패해도 자동으로 다시 보내지 않는다. 사용자 지시(2026-11-19)로 1·2·3번 조사 결과(해외 인기글 공통점, 내 글 제목과 조회 1만 회당 팔로우, 팔로워 결론과 운영 방침, 최근 분석 글 요약)를 함께 보낸다(`wsResearch`). 계정 이름은 보내지 않는다. 댓글의 GitHub 주소와 실습 코드는 AI가 아니라 앱이 확인된 값으로 넣는다.
- 지침 번호는 메뉴 번호와 다르다: `--step 1` 조사, `--step 2` 내 글, `--step 3` 글쓰기(메뉴 4번). 조사, 내 글 분석, 글쓰기 작업을 시작하기 전에 `node follower-api.mjs guidance --step N`으로 팔로워 성장 지침(사용자가 저장한 운영 방침과 현재 관측값에서 매번 새로 만든 글)을 읽고 따른다. 앱은 모델을 학습시키지 않고 이 지침을 매번 다시 읽어 붙인다.
- 운영 방침, 팔로워 목표, 판매할 강의도 `follower-growth.json`에 추가만 한다(`add-directive "<문장>"` 또는 화면의 저장 버튼). 강의의 가격, 수수료, 매출은 등록된 값만 쓰고 추정하지 않는다. 확정된 강의가 없으면 글에서 판매를 언급하지 않는다.
- 수치는 관측 시점과 범위를 함께 쓰고, 조회·도달·프로필 방문·팔로우·매출을 섞지 않는다. 상관을 인과로 단정하지 않는다. 출처 수준(공식, 검색 발췌, 제3자, 회사 주장, 가정)을 표기한다.

## 사용자 규칙(항상 지킨다)

- **게시 중단 상태**다(`posting-paused.json`). 사용자가 다시 켜라고 하기 전에는 어떤 SNS에도 게시하지 않는다. 게시는 사용자가 명시한 1건에만 적용한다. 글·댓글 전송이 실패하면 자동으로 다시 보내지 않고 사용자 확인 후에만 재전송한다.
- 글 초안은 첫 줄에 `제목 (by 메타)` 형식이다. 이 표기는 서명이며 Meta AI를 실제로 호출했다는 뜻이 아니다.
- 글에는 **GitHub 소스 링크를 항상** 넣고(공식 구현과 대체 도구를 구분), 짧은 실습을 함께 준다. 실습은 실행 확인/미검증을 표시한다. 글 본문에 지시문을 그대로 붙이지 않는다.
- **모든 화면에는 결론과 추천이 있어야 한다**(`verdict-ui.js`의 `pgVerdict`). 새 화면을 만들면 거기에 항목을 추가한다.
- 표와 그림은 폭이 좁아도 가로 스크롤이 생겨야 한다(`.tablewrap`).
- 근거 없는 숫자를 사실처럼 쓰지 않는다. 한국어 UI, 과장 없는 문구.

## 비밀과 개인정보

- Jev 키는 앱 화면의 "Jev AI" 메뉴에서 저장하거나 환경변수 `OPENROUTER_API_KEY`/`TYPESAFE_API_KEY`에 둔다. 앱에 저장한 키(`jev-api-key.txt`)가 환경변수보다 우선한다. 이 파일을 GitHub나 zip에 넣지 않는다.
- `follower-growth.json`에는 내 계정 관측값과 비공개 분석 글이 있다. GitHub나 zip, 공유본에 넣지 않는다.
- `state.json`에는 내 계정의 성과 수치와 회의 요약이 있다. 외부에 공유할 때는 `build-share.mjs`가 만든 개인정보 제외본만 쓴다.
- 로그인이 필요한 지표(Threads 인사이트, X 조회수)는 앱이 읽지 않는다.


# 소스 압축 파일 완성, Claude Code로 돌리는 법과 외부 접속 (by 메타)

소스를 압축해 뒀고, 다른 폴더에 풀어서 실제로 실행과 시험까지 확인했습니다. 외부 접속은 Claude Code에 그런 기능이 있는지 확인하지 못해서, 비밀번호 보호와 터널 방법으로 만들었습니다.

## 압축 파일

`C:\Users\simju\.aside\u\0\sessions\2026-11-14_gY9j715BJqI0v2xO\artifacts\AItutor21_소스_VSCode용.zip` (6MB, 파일 105개)

* **들어 있는 것:** 서버·화면 소스, 시험 파일, 데이터(`state.json` 등), 이미지 폴더, `CLAUDE.md`(Claude Code가 읽는 작업 안내), 시작 스크립트입니다.
* **빠진 것:** Jev API 키, 백업, 로그, 작업 기록, 회의·첨부 원본, 생성 이미지입니다. 압축본 안에 실제 키가 없는 것을 확인했습니다.
* **주의:** `state.json`에는 사용자 계정의 성과 수치와 회의 요약이 있습니다. 이 파일을 남에게 보내지 마세요.
* **검증:** 압축본을 다른 폴더에 풀어 시험 9종이 모두 통과했고 상태 검증도 정상이었습니다. 시험이 상위 폴더에 파일을 만들던 문제도 고쳤습니다.

## VS Code와 Claude Code로 돌리기

1. 압축을 풀면 `AItutor21-app` 폴더가 나옵니다.
2. VS Code로 그 폴더를 엽니다. 이 PC에는 VS Code와 `claude`(Claude Code)가 이미 설치돼 있습니다.
3. VS Code 터미널에서 `claude`를 실행하면 `CLAUDE.md`를 자동으로 읽습니다. 앱 구조, 반드시 지킬 규칙, 시험 방법이 들어 있습니다.
4. 앱은 터미널에서 `node server.mjs`로 켜고 [![](https://www.google.com/s2/favicons?domain=127.0.0.1&sz=64)http://127.0.0.1:18767/](http://127.0.0.1:18767/) 로 엽니다. Node 20 이상이 필요하고 패키지 설치는 필요 없습니다.

가장 중요한 규칙은 하나입니다. `index.html`은 직접 고치지 않습니다. 화면 파일(`*-ui.js`)을 고친 뒤 `node sync-interactions.mjs`를 실행해야 반영됩니다. 이 규칙도 `CLAUDE.md`에 적어 뒀습니다. 게시 중단, 초안의 GitHub 링크, 화면마다 결론·추천 같은 지금까지의 규칙도 같이 들어 있어서 Claude Code가 같은 지시를 반복해서 듣지 않아도 됩니다.

## 외부 접속

Claude Code에 로컬 앱 주소를 공유하는 기능이 있는지는 확인하지 못했습니다. 그래서 다음 방법을 만들었습니다. 이 앱은 로그인이 없어서, 주소를 아는 사람이 기록 조회와 조사 실행을 할 수 있습니다. 그래서 비밀번호가 먼저입니다.

1. **비밀번호로 켜기:** 앱 폴더에서 `start-external.cmd`를 실행하면 비밀번호를 묻고 서버를 켭니다. 읽기 전용 질문에 y라고 답하면 조회만 가능합니다. 조사 실행, 번역, Jev 호출, 키 저장이 막힙니다.
2. **터널 열기(셋 중 하나):**
   * VS Code 아래 "포트" 탭에서 18767을 포워딩하고 가시성을 Private으로 둡니다. 로그인한 본인만 접속됩니다. 가장 안전하고 쉽습니다.
   * `cloudflared tunnel --url http://127.0.0.1:18767`(별도 설치 필요)
   * Tailscale: 내 기기끼리만 접속합니다.
3. **접속:** 터널이 알려 주는 주소로 들어가 비밀번호를 입력합니다. 아이디는 아무 글자나 됩니다.

* **보호 장치:** 비밀번호가 있으면 모든 요청에 요구하고, 10번 틀리면 1분간 잠깁니다. 서버는 이 PC 안(127.0.0.1)에서만 열려 있습니다. 시험 9개로 확인했습니다.
* **한계:** 이 PC와 `start-external.cmd` 창이 켜져 있는 동안만 접속됩니다. 비밀번호 없이 포트를 공개하지 마세요.
* **Jev 키:** 읽기 전용이 아니면 비밀번호를 아는 사람이 Jev 호출로 요금을 쓸 수 있습니다. 읽기 전용 모드를 권합니다.

## 같이 바뀐 것

* 새 `server.mjs`로 운영 서버를 다시 켰습니다. 정상이고 Jev 키 상태도 그대로입니다.
* 공유 HTML 만드는 `build-share.mjs`는 이제 `dist/` 폴더에 저장합니다. 이 PC의 공유본 4개는 최신으로 다시 만들었습니다.

월요일 이후 Claude Code로 옮겨 작업하실 때 막히는 곳이 있으면 알려 주세요. 압축을 풀었을 때 안 되는 부분이 있으면 바로 고치겠습니다.
