# AItutor21 AI교육 스튜디오

해외 인기글 조사, 내 스레드 글 분석, 스레드 글 1개 자동 초안, 그리고 JEV 공모전 준비 화면과 Jev 판정 호출로 구성된 로컬 Node 앱입니다. 외부 npm 패키지가 없고(Node 20 이상), 서버는 기본으로 `127.0.0.1:18767`에만 엽니다.

![오피스 화면](docs/screenshots/office.png)

## 목차

1. [빠른 실행](#빠른-실행)
2. [화면 스크린샷](#화면-스크린샷)
3. [시스템 아키텍처](#시스템-아키텍처)
4. [SW 구성도](#sw-구성도)
5. [HW/NW 구성도](#hwnw-구성도)
6. [정보 아키텍처(IA)](#정보-아키텍처ia)
7. [ERD](#erd)
8. [작업 흐름 그림](#작업-흐름-그림)
9. [작업 안내(CLAUDE.md 전체 내용)](#작업-안내claudemd-전체-내용)
10. [결론과 추천](#결론과-추천)

## 빠른 실행

```
node server.mjs            # http://127.0.0.1:18767/
```

Windows는 `start-server.cmd`를 실행해도 됩니다. 패키지 설치는 필요 없습니다.

주의: 이 저장소에는 `state.json`(운영 상태, 내 계정 성과 수치 포함)이 들어 있지 않습니다. 기존 데이터로 실행하려면 `state.json`을 앱 폴더에 따로 복사해야 합니다. 시험은 `fixtures/state-fixture.json`을 쓰므로 `state.json` 없이도 돕니다.

## 팔로워 성장(2026-11-16 추가)

조회 중심이 아니라 팔로워 성장과 독자 재참여를 기준으로 보는 화면입니다. 메뉴 "3단계 작업"의 "팔로워 성장"에 있고, "2. 내 스레드 글 분석" 화면 위쪽의 초록색 카드에서도 열 수 있습니다.

- **지표 혼동 방지:** 계정 지표와 게시물 지표를 나누고, 관측값마다 범위(`account_daily`, `account_period`, `post_lifetime`), 관측 시각, 기간, 출처, 상태(확인됨, 수동 입력, 미확인)를 저장합니다. 조회는 회, 조회한 사람과 팔로우는 명으로 표시하고 미확인은 0으로 바꾸지 않습니다.
- **병목 분석:** 글마다 조회 1만 회당 프로필 방문과 팔로우를 계산하고, 관측 사실, 해석 가설, 부족한 근거, 다음 실험을 나눠 보여 줍니다. 비교 기준은 내 다른 글의 중앙값이며 업계 평균은 쓰지 않습니다.
- **후속 글 3개 추천:** 기준 글에서 유입형, 전문성형, 연재형 후보를 하나씩 만들고 3단계로 넘깁니다. 기대 효과는 가설로 표시합니다.
- **결론과 시사점:** 팔로워 성장, 분석 결과 한눈에, 3단계 화면 위쪽에 같은 결론과 시사점(관측에서 읽은 것과 그래서 할 일)을 항상 보여 줍니다.
- **팔로워 목표:** 목표, 기준선, 현재, 남은 수를 보여 줍니다. 기준선과 같은 출처의 관측만 쓰고 달성 예상일은 만들지 않습니다.
- **프롬프트:** 현재 결론, 시사점, 목표, 고른 후보로 글쓰기 프롬프트와 코딩 프롬프트를 만들어 복사할 수 있게 합니다. 3단계의 AI 다듬기 요청에도 같은 기준이 들어갑니다.
- **핵심 5단계 메뉴:** 1 해외 인기글 조사, 2 내 글 반응 분석, 3 스레드 자동화, 4 팔로워 늘리기 분석, 5 유료 강의 판매.
- **운영 방침과 단계별 지침:** 저장한 운영 방침과 현재 결론으로 1·2·3단계 지침을 매번 새로 만들어, 각 단계 화면에 보여 주고 작업 세션 요청에 자동으로 붙입니다(`node follower-api.mjs guidance --step N`). 모델을 학습시키는 것이 아니라 저장한 방침을 다시 읽어 붙이는 방식입니다.
- **5. 유료 강의 판매:** 노출에서 판매까지의 단계별 관측값, 판매할 강의 등록, 판매 전 점검표. 가격·수수료·매출은 등록된 값만 쓰고 단계 사이 전환율은 계산하지 않습니다.
- **분석 게시판:** 붙여 넣은 분석 보고서를 쌓아 둡니다. 자동 추가는 기본 꺼짐이고 저장 버튼을 누른 글만 저장합니다.
- **저장 위치:** `follower-growth.json`(이 PC에만 저장, 저장소 제외). `state.json`은 바꾸지 않습니다. 기존 기록은 `node follower-api.mjs migrate`로 옮깁니다.
- **하지 않는 것:** 게시, 댓글, 팔로우, 프로필 수정 기능은 없습니다.

```mermaid
flowchart LR
  S1["1. 해외 인기글 분석"] --> S2["2. 내 스레드 글 분석"]
  S2 --> FG["팔로워 성장<br/>지표 혼동 방지, 병목 분석"]
  FG -->|"후속 글 3개 후보<br/>유입형, 전문성형, 연재형"| S3["3. 스레드 글 자동화"]
  S3 -->|"검수: 제작 메모 유출, 팔로우 요청 반복, 다음에 얻을 것"| CP["복사(게시는 중단 상태)"]
  CP -.->|"24시간, 72시간 값 직접 입력"| FG
  ST[("state.json<br/>읽기만")] --> FG
  FG <--> FJ[("follower-growth.json<br/>관측값, 분석 게시판")]
```

## 화면 스크린샷

2026-11-16에 로컬 서버를 켜고 1440x900 크기로 찍은 실제 화면입니다. 개인 성과 수치가 중심인 화면(내 스레드 글 분석, 기존 성과 분석 등)은 넣지 않았습니다.

### 3단계 작업

| 1. 해외 인기글 분석 | 3. 스레드 글 자동화 |
| --- | --- |
| ![1단계 해외 인기글 분석](docs/screenshots/global.png) | ![3단계 스레드 글 자동화](docs/screenshots/writing.png) |

### JEV 공모전 준비

| Jev AI | 보안 사례 |
| --- | --- |
| ![Jev AI](docs/screenshots/jevhub.png) | ![보안 사례](docs/screenshots/jevcase.png) |

| 온톨로지 그래프 | 지식그래프 |
| --- | --- |
| ![온톨로지 그래프](docs/screenshots/jevonto.png) | ![지식그래프](docs/screenshots/kg.png) |

### 오피스와 시스템 구조

| 오피스 | 시스템 구조 |
| --- | --- |
| ![오피스](docs/screenshots/office.png) | ![시스템 구조](docs/screenshots/arch.png) |

## 시스템 아키텍처

앱의 "시스템 구조" 메뉴(`arch-ui.js`)가 그리는 그림을 그대로 저장한 것입니다. 실선은 앱이 직접 하는 일, 점선은 에이전트나 사람이 하는 일입니다.

![시스템 아키텍처](docs/diagrams/system-architecture.png)

위 그림에는 나중에 추가된 Jev 호출과 외부 접속 보호가 빠져 있어 아래 그림으로 보충합니다. `server.mjs`와 `jev-client.mjs` 기준입니다.

```mermaid
flowchart LR
  U["사용자 브라우저"] -->|"HTTP 127.0.0.1:18767"| G{"보호 단계"}
  T["터널 프로그램<br/>VS Code 포트 포워딩, cloudflared, Tailscale"] -.->|"이 PC 안에서 연결"| G
  G -->|"OFFICE_PASSWORD: HTTP Basic<br/>10회 실패 시 1분 잠금"| R{"OFFICE_READONLY=1 ?"}
  R -->|"GET만 통과"| S["server.mjs"]
  R -->|"아니면 전체 통과"| S
  S --> J["jev-client.mjs<br/>/api/jev/status, key, ask"]
  S --> B["jobs.mjs<br/>/api/jobs"]
  S --> L["translate.mjs<br/>/api/translate"]
  S --> W["workbench-api.mjs<br/>/api/workbench/*"]
  S --> M["meetings.mjs<br/>/api/meetings, /api/attachments"]
  J -->|"HTTPS"| OR["OpenRouter 또는 TypeSafe<br/>Jev 판정 모델"]
  B -->|"HTTPS GET"| PUB["공개 API<br/>Hacker News, GitHub, dev.to, Telegram, X syndication, Threads 공개 페이지"]
  L -->|"HTTPS"| GT["translate.googleapis.com"]
  J --- K[("jev-api-key.txt<br/>저장소에 넣지 않음")]
```

## SW 구성도

화면 모듈(브라우저 JS)을 `sync-interactions.mjs`가 `index.html` 하나로 조립하고, 서버 모듈이 파일을 읽고 씁니다.

![SW 구성도](docs/diagrams/sw-structure.png)

조립과 배포 흐름은 아래와 같습니다.

```mermaid
flowchart LR
  subgraph SRC["화면 모듈(직접 고치는 곳)"]
    A1["office-v2.js<br/>메뉴 그룹, 아이콘"]
    A2["global-ui.js, mine-analysis.js,<br/>writing-start.js, steps-ui.js"]
    A3["jev-*.js, arch-ui.js,<br/>verdict-ui.js 등"]
  end
  SRC -->|"node sync-interactions.mjs"| IDX["index.html<br/>조립 결과, 직접 고치지 않음"]
  IDX -->|"node test-*.mjs"| TST["시험<br/>임시 폴더, 임의 포트"]
  IDX -->|"node server.mjs"| APP["로컬 앱<br/>127.0.0.1:18767"]
  PA["public-approved.json<br/>공개 승인 데이터"] -->|"node build-share.mjs"| SH["dist/AItutor21_AI교육_스튜디오.html<br/>읽기 전용 공유본"]
  IDX --> SH
  SH -->|"privacyAudit: passed 확인"| OUT["외부 공유"]
```

## HW/NW 구성도

장비는 사용자 PC 한 대입니다. 서버는 루프백에만 열리고, 인터넷으로는 나가는 연결만 있습니다.

![HW/NW 구성도](docs/diagrams/hw-nw-structure.png)

그림은 외부 접속 기능을 넣기 전에 그려진 것입니다. 지금은 `start-external.ps1`로 비밀번호를 켠 뒤 터널을 쓰면 외부에서 접속할 수 있고, 소스는 이 공개(Public) GitHub 저장소에 git으로 올립니다.

## 정보 아키텍처(IA)

### 메뉴 구조

![정보 아키텍처: 메뉴 구조](docs/diagrams/ia-menu.png)

메뉴는 7개 그룹, 27개 화면입니다(`office-v2.js`의 `V2_GROUPS` 기준).

| 그룹 | 화면 |
| --- | --- |
| 3단계 작업 | 1. 해외 인기글 분석, 2. 내 스레드 글 분석, 3. 스레드 글 자동화, 분석 결과 한눈에 |
| JEV 공모전 준비 | Jev AI, 보안 공부, 보안 사례, 온톨로지 그래프, 공모전 자료팩, 사업계획서 공부, AI 공부 |
| 오피스 | 오피스, 임원회의, 전략지시 |
| 업무 | 보고·결정·결과, 분석·제안 기록 |
| 성과 | 기존 성과 분석, 첨부 조회수 분석, 게시물, 링크드인 성과 분석 |
| 자료 | 레퍼런스, 운영 원칙, 업무플로우, 지식그래프, 컨텍스트그래프, 연결상태 |
| 점검 | 점검·자기평가, 오늘 지시 목록, 시스템 구조 |

```mermaid
mindmap
  root((AItutor21 AI교육 스튜디오))
    3단계 작업
      1 해외 인기글 분석
      2 내 스레드 글 분석
      3 스레드 글 자동화
      분석 결과 한눈에
    JEV 공모전 준비
      Jev AI
      보안 공부
      보안 사례
      온톨로지 그래프
      공모전 자료팩
      사업계획서 공부
      AI 공부
    오피스
      오피스
      임원회의
      전략지시
    업무
      보고 결정 결과
      분석 제안 기록
    성과
      기존 성과 분석
      첨부 조회수 분석
      게시물
      링크드인 성과 분석
    자료
      레퍼런스
      운영 원칙
      업무플로우
      지식그래프
      컨텍스트그래프
      연결상태
    점검
      점검 자기평가
      오늘 지시 목록
      시스템 구조
```

### 데이터 구조

![정보 아키텍처: 데이터 구조](docs/diagrams/ia-data.png)

## ERD

데이터베이스는 없고 JSON 파일에 저장합니다. 아래 ERD는 `state.json`, `global-seeds.json`, `roles.json`, `inbox/` 파일의 실제 키 이름을 기준으로 그린 논리 모델입니다. 배열 안에 들어 있는 값(예: 글의 `metrics[]`)은 자식 엔티티로 표현했고, `evidenceIds`처럼 id 배열로 참조하는 관계는 다대다로 표시했습니다. 주요 필드만 적었습니다.

### 글, 지표, 글감

```mermaid
erDiagram
  STATE ||--|| ACCOUNT : "account"
  STATE ||--o{ SNAPSHOT : "snapshots"
  STATE ||--o{ POST : "posts"
  STATE ||--o{ DRAFT : "drafts"
  STATE ||--o{ MINE_UPDATE : "mineUpdates"
  STATE ||--o{ AUDIENCE_HISTORY : "audienceHistory"
  STATE ||--|| GLOBAL_TOPIC : "globalTopic"
  POST ||--o{ POST_METRIC : "metrics"
  POST ||--o| POST_DETAIL : "detail"
  AUDIENCE_HISTORY ||--o{ AUDIENCE_BAND : "bands"
  GLOBAL_TOPIC ||--o{ SEED : "seeds"
  GLOBAL_TOPIC ||--o{ CANDIDATE : "candidates"
  GLOBAL_TOPIC ||--o{ RESEARCH_UPDATE : "updates"
  SEED ||--o| SEED_GITHUB : "github"
  SEED ||--|| SEED_VERIFICATION : "verification"
  CANDIDATE ||--o{ CANDIDATE_HISTORY : "history"
  CANDIDATE }o--o| SEED : "promotedSeedId"

  STATE {
    number schemaVersion
    string updatedAt
    string appName
    string mode
  }
  ACCOUNT {
    string handle
    string url
  }
  SNAPSHOT {
    string id PK
    string observedAt
    string source
    string scope
    string periodStart
    string periodEnd
    object metrics "views, viewers, netFollowers, reactions, profileClicks"
    string note
  }
  POST {
    string id PK
    string title
    string permalink
    string insightUrl
    string status
    string publishedAt
    string source
    string hash
    string approval
    string replyPosted
    string ageNote
  }
  POST_METRIC {
    string observedAt
    number views
  }
  POST_DETAIL {
    string readAt
    number chars
    string text
    string source
  }
  DRAFT {
    string id PK
    string title
    string body
    string status
    string exerciseStatus
    string note
  }
  MINE_UPDATE {
    string id PK
    string at
    string from
    string requestId
    array added
    array changed
    array failed
    array rejected
    string note
  }
  AUDIENCE_HISTORY {
    string observedAt
    string source
    string scope
    string note
  }
  AUDIENCE_BAND {
    string label
    number percent
  }
  GLOBAL_TOPIC {
    string observedAt
    string method
    array limits
  }
  SEED {
    string id PK
    string platform
    string author
    string url
    string date
    object metrics "likes, reposts, replies, views, observedAt"
    string paraphrase
    array tags
    string hookTitle
    string hookKo
    array factLines
    string practiceShort
  }
  SEED_GITHUB {
    string name
    string url
    string relation "공식 구현 또는 대체 도구"
    object observed
    array history
  }
  SEED_VERIFICATION {
    string status
    string note
    array sources
  }
  CANDIDATE {
    string id PK
    string platform
    string title
    string url
    string sourceUrl
    string author
    string date
    string foundAt
    string status
    string promotedSeedId FK
  }
  CANDIDATE_HISTORY {
    string observedAt
    number points
    number comments
  }
  RESEARCH_UPDATE {
    string id PK
    string at
    string from
    string requestId
    string query
    array added
    array changed
    array failed
    array promoted
  }
```

### 역할, 업무, 근거, 그래프

```mermaid
erDiagram
  STATE ||--o{ AGENT : "agents"
  STATE ||--o{ TASK : "tasks"
  STATE ||--o{ EVIDENCE : "evidence"
  STATE ||--o{ DECISION : "decisions"
  STATE ||--o{ ANALYSIS_PROPOSAL : "analysisProposals"
  STATE ||--o{ INCIDENT : "incidents"
  STATE ||--o{ REFERENCE : "references"
  STATE ||--o{ LOG : "logs"
  STATE ||--|| KNOWLEDGE_GRAPH : "knowledgeGraph"
  STATE ||--|| CONTEXT_GRAPH : "contextGraph"
  ROLE ||--|| AGENT : "같은 id(01~20)"
  AGENT ||--o{ AGENT_HISTORY : "history"
  TASK }o--o{ AGENT : "agentIds"
  TASK }o--o{ EVIDENCE : "evidenceIds"
  DECISION }o--o{ EVIDENCE : "evidenceIds"
  INCIDENT }o--o{ EVIDENCE : "evidenceIds"
  ANALYSIS_PROPOSAL ||--o{ PROPOSAL_REVIEW : "review"
  PROPOSAL_REVIEW }o--o| EVIDENCE : "evidenceId"
  ANALYSIS_PROPOSAL }o--o{ KG_NODE : "graphIds.kg"
  ANALYSIS_PROPOSAL }o--o{ CG_NODE : "graphIds.cg"
  KNOWLEDGE_GRAPH ||--o{ KG_NODE : "nodes"
  KNOWLEDGE_GRAPH ||--o{ KG_EDGE : "edges"
  KG_EDGE }o--|| KG_NODE : "from, to"
  KG_NODE }o--o{ EVIDENCE : "evidenceIds"
  KG_NODE }o--o{ DECISION : "decisionIds"
  CONTEXT_GRAPH ||--o{ CG_NODE : "nodes"
  CONTEXT_GRAPH ||--o{ CG_EDGE : "edges"
  CG_EDGE }o--|| CG_NODE : "from, to"
  CG_NODE }o--o{ EVIDENCE : "evidenceIds"

  ROLE {
    string id PK
    string name
    string mode
    string purpose
    string output
    array rules
    boolean canPublish
    boolean canChangePrice
    boolean canSpendMoney
    object selfPlanning
    object feedback
    object emergencyHandover
  }
  AGENT {
    string id PK
    string name
    string team
    string status
    string currentTask
    string lastEvidence
    string lastRunAt
  }
  AGENT_HISTORY {
    string at
    string previousStatus
    string previousTask
    string previousEvidence
  }
  TASK {
    string id PK
    string title
    string status
    array agentIds FK
    array evidenceIds FK
    string note
  }
  EVIDENCE {
    string id PK
    string kind
    string status
    string source
    string claim
    string observedAt
  }
  DECISION {
    string id PK
    string status
    string question
    string choice
    array alternatives
    string reason
    array evidenceIds FK
    string reviewAfter
  }
  ANALYSIS_PROPOSAL {
    string id PK
    string kind
    string title
    string sourceSummary
    array analysis
    string proposal
    string reason
    array alternatives
    string status
    object action "groupId, optionId, label"
    string visibility
  }
  PROPOSAL_REVIEW {
    string who
    string finding
    string evidenceId FK
  }
  INCIDENT {
    string id PK
    string title
    string status
    string ownerRole
    string fixOwnerRole
    string facts
    string cause
    array correctiveActions
    string lesson
  }
  REFERENCE {
    string id PK
    string title
    string channel
    string url
    string observedAt
    number viewCount
    string verifiedScope
    string notVerified
  }
  LOG {
    string at
    string kind
    string text
  }
  KG_NODE {
    string id PK
    string label
    string type
    array evidenceIds FK
    array decisionIds FK
  }
  KG_EDGE {
    string from FK
    string to FK
    string label
  }
  CG_NODE {
    string id PK
    string label
    string type
    array evidenceIds FK
  }
  CG_EDGE {
    string from FK
    string to FK
    string label
  }
```

### 파일 단위 저장소

```mermaid
erDiagram
  APP_FOLDER ||--|| STATE_JSON : "state.json"
  APP_FOLDER ||--|| GLOBAL_SEEDS_JSON : "global-seeds.json"
  APP_FOLDER ||--|| ROLES_JSON : "roles.json"
  APP_FOLDER ||--|| REFERENCES_JSON : "references.json"
  APP_FOLDER ||--|| POSTING_PAUSED : "posting-paused.json"
  APP_FOLDER ||--o{ INBOX_ITEM : "inbox/*.json"
  APP_FOLDER ||--o{ JOB_RECORD : "jobs/*.json"
  APP_FOLDER ||--o| JEV_KEY : "jev-api-key.txt"
  APP_FOLDER ||--o| PUBLIC_APPROVED : "public-approved.json"
  GLOBAL_SEEDS_JSON ||--|| STATE_JSON : "apply-research.mjs가 globalTopic에 반영"
  PUBLIC_APPROVED ||--o| SHARE_HTML : "build-share.mjs"

  STATE_JSON {
    string role "운영 상태 원본, 저장소 제외"
    string writer "apply-mine.mjs, apply-research.mjs"
  }
  GLOBAL_SEEDS_JSON {
    string role "글감, 후보, 조사 기록"
  }
  ROLES_JSON {
    array roles "역할 계약 20개"
    array reviewPairs
    number maxRevisionRounds
  }
  REFERENCES_JSON {
    array items
  }
  POSTING_PAUSED {
    boolean paused
    string since
    string reason
  }
  INBOX_ITEM {
    string id PK
    string text
    string createdAt
    string status
    string source
    string note
  }
  JOB_RECORD {
    string role "조사, 원문 읽기 작업 기록"
  }
  JEV_KEY {
    string role "Jev API 키, 저장소 제외"
  }
  PUBLIC_APPROVED {
    string role "공개 승인된 데이터만"
  }
  SHARE_HTML {
    string path "dist/AItutor21_AI교육_스튜디오.html"
    string check "privacyAudit: passed"
  }
```

## 작업 흐름 그림

### 3단계 작업

```mermaid
flowchart TD
  S1["1단계: 해외 인기글 분석<br/>jobs.mjs가 공개 API에서 글과 반응 수치를 읽음"] --> SD[("global-seeds.json<br/>글감, 후보")]
  SD -->|"apply-research.mjs"| ST[("state.json")]
  S2["2단계: 내 스레드 글 분석<br/>붙여 넣은 수치, 공개 페이지 확인"] -->|"apply-mine.mjs"| ST
  ST --> S3["3단계: 스레드 글 자동화<br/>근거 글을 고르고 유머형 글 1개 초안"]
  S3 --> CK{"발행 전 검수<br/>GitHub 소스 링크, 실습 표시, 근거 표기"}
  CK -->|"막힘"| FIX["이유 표시 후 수정"]
  FIX --> S3
  CK -->|"통과"| JV["Jev 판정(선택)<br/>확률 참고값, 글을 막지 않음"]
  JV --> CP["제목과 본문 복사"]
  CP --> HM{"사용자 승인"}
  HM -.->|"현재 게시 중단: posting-paused.json"| STOP["앱은 게시하지 않음"]
```

### Jev 판정 호출 순서

```mermaid
sequenceDiagram
  participant B as 브라우저 화면
  participant S as server.mjs
  participant J as jev-client.mjs
  participant P as OpenRouter 또는 TypeSafe
  B->>S: POST /api/jev/ask (요청 JSON)
  S->>S: 동일 출처, 크기, 읽기 전용 여부 확인
  S->>J: ask(요청)
  J->>J: 키 선택(앱에 저장한 키가 환경변수보다 우선)
  J->>P: HTTPS 요청
  P-->>J: 분류, 점수, 예/아니오 확률
  J-->>S: 상태 코드와 본문(키는 포함하지 않음)
  S-->>B: 판정 결과
  Note over B,S: 브라우저는 API 키를 보지 못한다
```

### 데이터를 바꾸는 길

```mermaid
flowchart LR
  IN["조사 결과, 붙여 넣은 수치"] --> TOOL["apply-mine.mjs<br/>apply-research.mjs"]
  TOOL --> BK["백업 생성"]
  BK --> VAL["검증<br/>validate-state.mjs"]
  VAL -->|"ok: true"| ST[("state.json<br/>기존 글과 이력은 지우지 않고 추가")]
  VAL -->|"실패"| RJ["반영하지 않음"]
```

## 작업 안내(CLAUDE.md 전체 내용)

아래는 저장소의 [CLAUDE.md](CLAUDE.md)에 적힌 내용 전체입니다. Claude Code가 이 폴더에서 작업할 때 읽는 안내이며, 사람이 작업할 때도 같은 규칙을 따릅니다.

> 한국어로 답하고, 이모지와 em dash는 쓰지 않는다. 답변은 제목으로 시작한다.

### 무엇인가

로컬 Node 앱이다. 외부 npm 패키지가 없다(Node 20 이상). 해외 인기글 조사 → 내 스레드 글 분석 → 스레드 글 1개 자동 초안, 그리고 JEV 공모전 준비 화면과 Jev 판정 호출로 구성된다.
서버는 기본으로 `127.0.0.1:18767`에만 연다.

### 실행

```
node server.mjs            # http://127.0.0.1:18767/
```

Windows는 `start-server.cmd`. 포트는 `PORT`, 데이터 폴더는 `OFFICE_DATA_ROOT`로 바꾼다(시험이 이 값을 쓴다).

### 외부에서 접속 (Claude Code 자체에는 주소 공유 기능이 없다)

서버는 127.0.0.1에만 열려 있으므로 터널 프로그램이 이 PC 안에서 연결한다. **반드시 비밀번호를 먼저 켠다.**

```
powershell -File start-external.ps1      # 비밀번호를 물어보고 OFFICE_PASSWORD를 설정해 서버를 켠다
```

- `OFFICE_PASSWORD` 설정 시: 모든 요청에 비밀번호(HTTP Basic, 아이디는 아무거나) 필요, 터널 주소 Host 허용, 10회 실패 시 1분 잠금.
- `OFFICE_READONLY=1`: GET만 허용(조사 실행, 번역, Jev 호출, 키 저장 모두 막힘). 남에게 보여 주기만 할 때 권장.
- 터널 예: VS Code 터미널 옆 "포트" 탭에서 18767 포워딩(가시성은 Private 권장, 로그인한 본인만), 또는 `cloudflared tunnel --url http://127.0.0.1:18767`, 또는 Tailscale.
- 비밀번호 없이 `0.0.0.0` 등으로 바꾸거나 포트 포워딩으로 공개하지 않는다.

### 소스 구조

- 서버: `server.mjs`(진입점), `jobs.mjs`(조사·원문 읽기 작업), `jev-client.mjs`(Jev 호출, TypeSafe 또는 OpenRouter), `translate.mjs`, `apply-research.mjs`·`apply-mine.mjs`(글·수치 반영 도구), `workbench-api.mjs`, `meetings.mjs`, `build-share.mjs`, `sync-interactions.mjs`, `validate-state.mjs`
- 화면 모듈(브라우저 JS): `global-ui.js`, `mine-analysis.js`, `mine-cause-ui.js`, `steps-ui.js`, `writing-start.js`, `adapt-write.js`, `plan-core.js`, `plan-ui.js`, `result-posts.js`, `translate-ui.js`, `lkd-ui.js`, `jev-*.js`, `arch-ui.js`, `sns-hub-ui.js`, `verdict-ui.js`, `office-v2.js`, `decision-ui.js`, `analysis-ui.js`, `writing-ui.js`, `quality-ui.js`, `reference-ui.js`, `decision-engine.cjs`
- 데이터: `state.json`(운영 상태), `global-seeds.json`(글감), `roles.json`, `references.json`, `posting-paused.json`
- 조립 결과: `index.html`. **직접 고치지 않는다.**

### 가장 중요한 규칙: 화면 파일을 고친 뒤 반드시 조립한다

1. 화면 모듈(`*-ui.js` 등)을 고친다.
2. `node sync-interactions.mjs` 를 실행하면 모듈이 `index.html`로 합쳐진다. 새 모듈이나 새 메뉴는 `sync-interactions.mjs`의 파일 목록과 메뉴 등록 블록, `office-v2.js`의 메뉴 그룹·아이콘에 추가한다.
3. 시험을 돌린다(아래).
4. 공유용 읽기 전용 HTML은 `node build-share.mjs`로 만든다. 결과는 `dist/AItutor21_AI교육_스튜디오.html`이고 개인정보 검사 `privacyAudit: passed`가 나와야 한다.

### 시험

`test-*.mjs`를 각각 `node test-xxx.mjs`로 실행한다. 출력의 `"passed": N`을 본다. 주요: `test.mjs` 12, `test-writing-routes.mjs` 8, `test-jobs.mjs` 21, `test-board.mjs` 10, `test-plan.mjs` 9, `test-adapt-write.mjs` 10, `test-mine.mjs` 12, `test-mine-cause.mjs` 8, `test-jev.mjs` 13, `test-jev-cases.mjs` 11, `test-jev-live.mjs` 10, `test-jev-or.mjs` 5, `test-jev-decide.mjs` 10, `test-auth.mjs` 9, `test-follower.mjs` 18. `node validate-state.mjs`는 `"ok": true`여야 한다.
서버를 띄우는 시험은 `test-isolation.mjs`로 임시 폴더와 임의 포트에서 돌므로 운영 데이터를 건드리지 않는다.

### 데이터를 바꾸는 규칙

- `state.json`의 `posts`, `snapshots`, `mineUpdates`, `globalTopic`은 `apply-mine.mjs`, `apply-research.mjs`로만 바꾼다. 기존 글과 이력은 지우지 않는다. 바꾸기 전에 백업한다.
- 수치는 관측 시점과 범위를 함께 쓰고, 조회·도달·프로필 방문·팔로우·매출을 섞지 않는다. 상관을 인과로 단정하지 않는다. 출처 수준(공식, 검색 발췌, 제3자, 회사 주장, 가정)을 표기한다.

### 사용자 규칙(항상 지킨다)

- **게시 중단 상태**다(`posting-paused.json`). 사용자가 다시 켜라고 하기 전에는 어떤 SNS에도 게시하지 않는다. 게시는 사용자가 명시한 1건에만 적용한다. 글·댓글 전송이 실패하면 자동으로 다시 보내지 않고 사용자 확인 후에만 재전송한다.
- 글 초안은 첫 줄에 `제목 (by 메타)` 형식이다. 이 표기는 서명이며 Meta AI를 실제로 호출했다는 뜻이 아니다.
- 글에는 **GitHub 소스 링크를 항상** 넣고(공식 구현과 대체 도구를 구분), 짧은 실습을 함께 준다. 실습은 실행 확인/미검증을 표시한다. 글 본문에 지시문을 그대로 붙이지 않는다.
- **모든 화면에는 결론과 추천이 있어야 한다**(`verdict-ui.js`의 `pgVerdict`). 새 화면을 만들면 거기에 항목을 추가한다.
- 표와 그림은 폭이 좁아도 가로 스크롤이 생겨야 한다(`.tablewrap`).
- 근거 없는 숫자를 사실처럼 쓰지 않는다. 한국어 UI, 과장 없는 문구.

### 비밀과 개인정보

- Jev 키는 앱 화면의 "Jev AI" 메뉴에서 저장하거나 환경변수 `OPENROUTER_API_KEY`/`TYPESAFE_API_KEY`에 둔다. 앱에 저장한 키(`jev-api-key.txt`)가 환경변수보다 우선한다. 이 파일을 GitHub나 zip에 넣지 않는다.
- `state.json`에는 내 계정의 성과 수치와 회의 요약이 있다. 외부에 공유할 때는 `build-share.mjs`가 만든 개인정보 제외본만 쓴다.
- 로그인이 필요한 지표(Threads 인사이트, X 조회수)는 앱이 읽지 않는다.

## 결론과 추천

- **결론:** 이 앱은 PC 한 대에서 도는 로컬 앱이고, 데이터는 JSON 파일에 있으며, 브라우저는 API 키를 보지 못합니다. 게시는 중단 상태라 앱이 SNS에 글을 올리지 않습니다.
- **추천:** 처음 보는 사람은 "빠른 실행"으로 켠 뒤 3단계 작업 메뉴를 순서대로 써 보세요. 화면을 고칠 때는 화면 모듈을 고치고 `node sync-interactions.mjs`를 반드시 실행하세요.
- **근거와 한계:** 구성도 5장은 앱의 "시스템 구조" 화면을 2026-11-16에 저장한 것이라 그 뒤의 변경(Jev 호출, 외부 접속 보호, git 저장소)은 Mermaid 그림으로 보충했습니다. ERD는 JSON 키 이름에서 뽑은 논리 모델이며 실제 데이터베이스 스키마가 아닙니다.

이전 README(로컬 파일럿 시절의 기록)는 [docs/HISTORY.md](docs/HISTORY.md)에 그대로 보존했습니다.
