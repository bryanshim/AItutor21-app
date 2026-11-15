/* AI Office 결정 워크벤치 엔진 (UMD). 순수 함수: 입력 state를 변경하지 않고 복제본을 반환한다.
 * module.exports / window.OfficeDecisions. 규칙 기반 생성이며 LLM 실행·실세계 검증이 아니다. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root && typeof root === "object") root.OfficeDecisions = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this), function () {
  "use strict";
  var VERSION = 1, CAP = 20, REQ_CAP = 60;
  var FACT_KEYS = ["name", "menu", "price", "location", "hours"];
  var FACT_KO = { name: "가게 이름", menu: "대표 메뉴", price: "가격", location: "위치", hours: "영업시간" };
  var DEMO_FACTS = { name: "달빛 가상카페", menu: "수제 레몬차", price: "4,500원", location: "가상시 예시동 1번지", hours: "09:00~18:00" };
  var GROUP_ORDER = ["route", "deliverable", "publication", "writing"];

  var CATALOGUE = [
    { id: "route", label: "1. 경로 선택", question: "무엇부터 확인할까요?", options: [
      { id: "institution", label: "기관·단체 출강", boardLabel: "기관·단체 출강", owners: ["교육 운영", "사람 승인"],
        consequence: "기관·단체 출강 준비 계획(대상·샘플 강의·견적·계약)을 만듭니다. 가격·계약은 미확정이라 막힘 작업으로 남고, 판매 준비 완료로 보지 않습니다." },
      { id: "public-class", label: "일반인 유료 실습반", boardLabel: "일반인 유료 실습반", owners: ["교육 설계", "사람 승인"],
        consequence: "일반인 유료 실습반 준비 계획(모집 대상·실습 구성·수요 확인)을 만듭니다. 가격·환불·결제는 미확정이라 막힘으로 남습니다." },
      { id: "enterprise", label: "기업 맞춤교육", boardLabel: "기업 맞춤교육", owners: ["교육 설계", "사람 승인"],
        consequence: "기업 맞춤교육 준비 계획(업무 파악·자료 범위·성과 기준·견적)을 만듭니다. 고객 요구는 미확인이며 견적·계약은 막힘입니다." },
      { id: "free-demand", label: "무료 익명 수요 확인", owners: ["콘텐츠 기획", "조사"],
        consequence: "이름·연락처 없이 관심만 묻는 3단계 수요 확인 계획을 만들고 대기 작업 3개를 추가합니다. 실행은 하지 않습니다." },
      { id: "course-prep", label: "유료 교육 준비 점검", owners: ["교육 운영", "사람 승인"],
        consequence: "준비 점검표를 만듭니다. 상품·가격·환불·결제가 미확정이라 관련 작업은 '막힘'으로 남습니다." },
      { id: "hold", label: "경로 보류", owners: ["운영 총괄"],
        consequence: "경로 작업을 만들지 않고 '보류' 작업만 막힘으로 기록합니다. 사람이 재개를 정해야 합니다." } ] },
    { id: "deliverable", label: "2. 산출물 선택", question: "무엇을 만들까요?", options: [
      { id: "promo", label: "가게 홍보글 초안", owners: ["콘텐츠 제작", "사람 검토"], needsFacts: true,
        consequence: "입력한 5가지 사실(이름·메뉴·가격·위치·영업시간)만으로 복사 가능한 초안을 만듭니다. 빠진 사실이 있으면 만들지 않고 막힘으로 표시합니다." },
      { id: "video", label: "30초 소개영상 대본", boardLabel: "30초 소개영상", owners: ["영상 기획", "사람 검토"], needsFacts: true,
        consequence: "입력한 5가지 사실만으로 30초 영상 대본(제안)을 만듭니다. 영상은 제작·렌더링되지 않습니다. 빠진 사실이 있으면 막힘입니다." },
      { id: "office", label: "AI 오피스 구축 계획", boardLabel: "AI 오피스 구축", owners: ["운영 총괄", "사람 승인"],
        consequence: "AI 오피스 구축 단계 계획(제안)을 만듭니다. 실제 구축·배포는 하지 않으며 운영 반영은 사람 승인 전까지 막힘입니다." },
      { id: "lesson", label: "실습 3단계 계획", owners: ["교육 설계", "실습"],
        consequence: "가상 가게 실습 3단계 제안서를 만듭니다. 아직 실행되지 않은 제안이며 작업은 대기 상태입니다." },
      { id: "research", label: "조사 과제 만들기", owners: ["조사"],
        consequence: "구체적인 조사 질문과 방법을 담은 과제를 만듭니다. 수집된 결과는 없으며 지어내지 않습니다." } ] },
    { id: "publication", label: "3. 게시 선택", question: "게시 전에 어떻게 할까요?", options: [
      { id: "series", label: "승인 시리즈 범위 점검표", boardLabel: "승인 시리즈 자동", owners: ["운영 총괄", "사람 승인"],
        consequence: "시리즈 범위·승인 규칙 점검표를 만듭니다. 자동 게시는 설정하지 않고 승인 규칙 작업은 사람 승인 전까지 막힘입니다." },
      { id: "review", label: "게시 전 점검표", boardLabel: "매번 임원 승인", owners: ["견제", "사람 검토", "외부 확인"],
        consequence: "점검표를 만들고 사람·외부 확인 작업을 '막힘'으로 둡니다. 게시·승인 상태는 바뀌지 않습니다." },
      { id: "revise", label: "현재 홍보글 줄이기", owners: ["콘텐츠 제작"],
        consequence: "산출물이 '홍보글 초안'일 때 그 초안을 실제로 더 짧게 다시 씁니다. 초안이 없으면 막힘입니다." },
      { id: "hold", label: "게시 보류", boardLabel: "보류", owners: ["발행 담당", "사람 승인"],
        consequence: "발행 담당 작업을 막힘으로 기록합니다. 실제 게시·SNS 승인은 이 앱이 바꾸지 않습니다." } ] }
  ,
    { id: "writing", label: "4. 글쓰기 전략", question: "어떤 글쓰기 전략의 초안을 쓸까요?", options: [
      { id: "followup", label: "후속편 이어가기", owners: ["첫 문장 작가", "반박 담당"],
        consequence: "사전에 작성해 둔 '후속편 이어가기' 전략 초안을 그대로 불러옵니다. 새로 AI를 호출하지 않으며 게시되지 않고 독립 검토·승인 전까지 대기합니다." },
      { id: "empathy", label: "공감형 문제 제기", owners: ["첫 문장 작가", "반박 담당"],
        consequence: "사전에 작성해 둔 '공감형' 전략 초안을 그대로 불러옵니다. 새로 AI를 호출하지 않으며 게시되지 않고 독립 검토·승인 전까지 대기합니다." },
      { id: "build-log", label: "만든 과정 공개(빌드로그)", owners: ["첫 문장 작가", "반박 담당"],
        consequence: "사전에 작성해 둔 '빌드로그' 전략 초안을 그대로 불러옵니다. 새로 AI를 호출하지 않으며 게시되지 않고 독립 검토·승인 전까지 대기합니다." } ] }
  ];

  function err(status, msg) { var e = new Error(msg); e.status = status; return e; }
  function clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function nowIso() { return new Date().toISOString(); }
  function findGroup(id) { for (var i = 0; i < CATALOGUE.length; i++) if (CATALOGUE[i].id === id) return CATALOGUE[i]; return null; }
  function findOption(g, id) { if (!g) return null; for (var i = 0; i < g.options.length; i++) if (g.options[i].id === id) return g.options[i]; return null; }
  function catalogue() { return clone(CATALOGUE); }

  function cleanFacts(f) {
    var out = {};
    if (f == null) f = {};
    if (typeof f !== "object" || Array.isArray(f)) throw err(400, "facts는 객체여야 합니다.");
    FACT_KEYS.forEach(function (k) {
      var v = f[k];
      if (v == null) v = "";
      if (typeof v !== "string" && typeof v !== "number") throw err(400, "facts." + k + " 값은 글자여야 합니다.");
      out[k] = String(v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
    });
    return out;
  }
  function missingOf(f) { return FACT_KEYS.filter(function (k) { return !f[k]; }); }
  function missingKo(f) { return missingOf(f).map(function (k) { return FACT_KO[k]; }); }
  function factCount(f) { return FACT_KEYS.length - missingOf(f).length; }

  function freshWb() { return { version: VERSION, revision: 0, latest: null, facts: {}, selections: {}, runs: [], history: [], requests: [] }; }
  var RES_STATUS = { "draft-ready": 1, proposed: 1, blocked: 1, checklist: 1, reverted: 1 };
  var CK_STATE = { pass: 1, fail: 1, "needs-human": 1, "needs-external": 1, blocked: 1, unknown: 1, pending: 1 };
  var KINDS = { run: 1, undo: 1, reset: 1 };
  var ID_RE = /^[A-Za-z0-9_.:\-]{1,80}$/;
  function str(v, n) { return typeof v === "string" ? v.slice(0, n || 4000) : undefined; }
  function isObj(o) { return !!o && typeof o === "object" && !Array.isArray(o); }
  function hashText(t) { t = String(t == null ? "" : t); var x = 0x811c9dc5; for (var i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return "fnv1a32:" + ("00000000" + x.toString(16)).slice(-8) + ":" + t.length; }
  function validOpt(gid, oid) { return typeof gid === "string" && typeof oid === "string" && !!findOption(findGroup(gid), oid); }
  function strList(a, n, m) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }).slice(0, n).map(function (x) { return x.slice(0, m); }) : []; }
  function safeChoices(c) { var o = {}; GROUP_ORDER.forEach(function (g) { o[g] = isObj(c) && validOpt(g, c[g]) ? c[g] : null; }); return o; }
  function safeTasks(a) {
    if (!Array.isArray(a)) return [];
    return a.slice(0, 8).filter(function (o) { return isObj(o) && typeof o.title === "string" && o.title; }).map(function (o) {
      return { title: str(o.title, 300), status: o.status === "blocked" ? "blocked" : "pending", ownerRole: str(o.ownerRole, 80) || "미지정", note: str(o.note, 300) || "" };
    });
  }
  function safeResult(r, gid, oid) {
    if (!isObj(r) || typeof r.title !== "string" || typeof r.body !== "string" || !RES_STATUS[r.status]) return null;
    if (gid != null && !validOpt(gid, oid)) return null;
    if (r.groupId != null && r.groupId !== gid) return null;
    if (r.optionId != null && r.optionId !== oid) return null;
    var o = { title: str(r.title, 300), body: str(r.body, 20000), status: r.status, groupId: gid == null ? null : gid, optionId: gid == null ? null : oid, explanation: str(r.explanation, 2000) || "", tasks: safeTasks(r.tasks) };
    ["id", "scope", "at", "draft", "revisionLabel", "sourceDraftId", "sourceTitle", "sourceBody", "sourceHash", "checkedText", "checkedHash", "originalBody", "proposalHash", "strategyId", "strategyLabel", "strategyBody", "strategyHash", "strategyComment"].forEach(function (k) { if (typeof r[k] === "string") o[k] = r[k].slice(0, 20000); });
    if (r.mode === "demo" || r.mode === "local") o.mode = r.mode;
    if (o.sourceDraftId && !ID_RE.test(o.sourceDraftId)) return null;
    if (Number.isInteger(r.revision)) o.revision = r.revision;
    if (Array.isArray(r.sourceEvidenceIds)) o.sourceEvidenceIds = strList(r.sourceEvidenceIds, 10, 80);
    if (Array.isArray(r.owners)) o.owners = strList(r.owners, 6, 80);
    if (Array.isArray(r.missing)) o.missing = strList(r.missing, 6, 40);
    if (Array.isArray(r.checks)) o.checks = r.checks.filter(function (k) { return isObj(k) && typeof k.label === "string"; }).slice(0, 20).map(function (k) { var x = { label: k.label.slice(0, 500), state: CK_STATE[k.state] ? k.state : "unknown" }; if (typeof k.kind === "string") x.kind = k.kind.slice(0, 20); return x; });
    if (isObj(r.facts)) { try { o.facts = cleanFacts(r.facts); } catch (e) {} }
    o.nextTasks = Array.isArray(r.nextTasks) ? r.nextTasks.slice(0, 8).filter(function (t) { return isObj(t) && typeof t.title === "string"; }).map(function (t) { return { id: str(t.id, 80) || "", title: t.title.slice(0, 300), status: t.status === "blocked" ? "blocked" : "pending", ownerRole: str(t.ownerRole, 80) || "미지정" }; }) : [];
    if (isObj(r.before)) o.before = safeChoices(r.before);
    if (isObj(r.after)) o.after = safeChoices(r.after);
    if (isObj(r.changed)) { var ch = {}; ["tasks", "evidence", "kgNodes", "cgNodes"].forEach(function (k) { var v = r.changed[k]; if (isObj(v)) ch[k] = { added: strList(v.added, 50, 80), removed: strList(v.removed, 50, 80), updated: strList(v.updated, 50, 80) }; }); o.changed = ch; }
    return o;
  }
  function safeSel(gid, s) {
    if (!isObj(s) || !validOpt(gid, s.optionId)) return null;
    var res = safeResult(s.result, gid, s.optionId); if (!res) return null;
    var facts = {}; try { facts = cleanFacts(s.facts); } catch (e) {}
    var o = { optionId: s.optionId, facts: facts, result: res, at: str(s.at, 40) || "" };
    if (typeof s.sourceDraftId === "string" && ID_RE.test(s.sourceDraftId)) o.sourceDraftId = s.sourceDraftId;
    return o;
  }
  function normSelections(sel) { var out = {}; if (isObj(sel)) GROUP_ORDER.forEach(function (g) { var s = safeSel(g, sel[g]); if (s) out[g] = s; }); return out; }
  function safeLatest(l, sel) { return isObj(l) && typeof l.groupId === "string" && sel[l.groupId] ? { groupId: l.groupId, optionId: sel[l.groupId].optionId, at: str(l.at, 40) || "" } : null; }
  function safeAny(r) { if (!isObj(r)) return null; var g = r.groupId == null ? null : r.groupId, o = r.optionId == null ? null : r.optionId; return safeResult(r, g, o); }
  function normWb(wb) {
    var w = freshWb();
    if (!isObj(wb)) return w;
    w.revision = Number.isInteger(wb.revision) && wb.revision >= 0 ? wb.revision : 0;
    if (isObj(wb.facts)) { try { w.facts = cleanFacts(wb.facts); } catch (e) { w.facts = {}; } }
    if (wb.mode === "demo" || wb.mode === "local") w.mode = wb.mode;
    w.selections = normSelections(wb.selections);
    w.latest = safeLatest(wb.latest, w.selections);
    w.runs = (Array.isArray(wb.runs) ? wb.runs : []).slice(-CAP).map(safeAny).filter(Boolean);
    w.history = (Array.isArray(wb.history) ? wb.history : []).slice(-CAP).filter(function (h) { return isObj(h) && KINDS[h.kind]; }).map(function (h) {
      var o = { kind: h.kind, revision: Number.isInteger(h.revision) ? h.revision : 0, at: str(h.at, 40) || "", before: safeChoices(h.before), after: safeChoices(h.after), undone: h.undone === true };
      if (validOpt(h.groupId, h.optionId)) { o.groupId = h.groupId; o.optionId = h.optionId; }
      if (typeof h.sourceDraftId === "string" && ID_RE.test(h.sourceDraftId)) o.sourceDraftId = h.sourceDraftId;
      if (typeof h.resultId === "string") o.resultId = h.resultId.slice(0, 80);
      if (h.kind === "run" && isObj(h._sel)) {
        o._sel = normSelections(h._sel); o._latest = safeLatest(h._latest, o._sel);
        o._facts = {}; if (isObj(h._facts)) { try { o._facts = cleanFacts(h._facts); } catch (e) {} }
        if (h._mode === "demo" || h._mode === "local") o._mode = h._mode;
      }
      return o;
    });
    w.requests = (Array.isArray(wb.requests) ? wb.requests : []).slice(-REQ_CAP).filter(function (q) { return isObj(q) && typeof q.requestId === "string" && ID_RE.test(q.requestId) && KINDS[q.kind]; }).map(function (q) {
      var res = safeAny(q.result); if (!res) return null;
      var o = { requestId: q.requestId, kind: q.kind, result: res }; if (typeof q.fp === "string") o.fp = q.fp.slice(0, 20000); return o;
    }).filter(Boolean);
    return w;
  }
  function choicesOf(sel) {
    var o = {};
    GROUP_ORDER.forEach(function (g) { o[g] = sel && sel[g] ? sel[g].optionId : null; });
    return o;
  }
  function choiceLabel(gid, oid) { var op = findOption(findGroup(gid), oid); return op ? op.label : "선택 없음"; }

  /* ---------- 생성 규칙 ---------- */
  function promoDraft(f) {
    return f.name + " 안내\n• 메뉴: " + f.menu + "\n• 가격: " + f.price + "\n• 위치: " + f.location + "\n• 영업시간: " + f.hours;
  }
  function promoShort(f) { return f.name + " | " + f.menu + " " + f.price + " | " + f.location + " | " + f.hours; }
  function T(title, status, ownerRole, note) { return { title: title, status: status, ownerRole: ownerRole, note: note || "" }; }

  function draftChecks(body) {
    var t = String(body || ""), n = t.length, nums = t.match(/\d[\d,.]*\s*(?:%|원|명|개|년|일|시간|회|배)?/g) || [];
    var strong = t.match(/최고|무조건|보장|100\s*%|1위|확실|반드시|전통|독점|유일/g) || [];
    var pii = /[\w.+-]+@[\w-]+\.[\w.]+|0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}/.test(t);
    var urls = t.match(/https?:\/\/\S+/g) || [];
    return [
      { label: "형식 점검: 500자 이내 (현재 " + n + "자)", state: n <= 500 ? "pass" : "fail", kind: "syntax" },
      { label: "형식 점검: 이메일·전화번호 패턴 " + (pii ? "발견" : "없음"), state: pii ? "fail" : "pass", kind: "syntax" },
      { label: "형식 점검: 링크 " + urls.length + "개", state: urls.length ? "needs-human" : "pass", kind: "syntax" },
      { label: "문구 점검: 단정·과장 후보 " + (strong.length ? "[" + strong.filter(function (x, i, a) { return a.indexOf(x) === i; }).join(", ") + "]" : "없음"), state: strong.length ? "needs-human" : "pass", kind: "syntax" },
      { label: "사실 미검증: 본문 속 숫자·기간·주장 " + (nums.length ? "[" + nums.map(function (x) { return x.trim(); }).slice(0, 8).join(", ") + "]" : "없음") + " 은 실제와 맞는지 확인 전", state: "needs-external", kind: "fact" },
      { label: "사실 미검증: 가격·영업시간·상호 같은 실제 정보 외부 확인", state: "needs-external", kind: "fact" },
      { label: "게시 승인(사람)", state: "needs-human", kind: "human" }];
  }
  function generate(gid, oid, facts, sel, ctx) {
    ctx = ctx || {};
    if (gid === "writing") {
      var row = (Array.isArray(ctx.writingStrategies) ? ctx.writingStrategies : []).filter(function (w) { return w && w.id === oid && typeof w.body === "string" && w.body.trim(); })[0];
      var wown = findOption(findGroup(gid), oid).owners.slice();
      if (!row) return { title: "전략 초안 없음", status: "blocked", body: "선택한 전략(" + oid + ")의 사전 작성 초안이 state.writingStrategies에 없어 만들지 않았습니다. 새로 지어내지 않습니다.", explanation: "사전 작성 초안이 있어야 선택할 수 있습니다.", tasks: [T("전략 초안 준비 요청", "blocked", "첫 문장 작가", "초안 없음")], owners: wown };
      var wb0 = row.body.slice(0, 5000);
      var out = { title: "글쓰기 전략 초안: " + short(row.label || oid, 30), status: "draft-ready", draft: wb0, body: wb0,
        explanation: "사전에 작성한 전략별 초안을 선택. 독립 검토·실습·게시 승인 대기",
        strategyId: oid, strategyLabel: str(row.label, 200), strategyBody: wb0, strategyHash: hashText(wb0),
        tasks: [T("전략 초안 독립 검토", "pending", "반박 담당"), T("초안 속 사실·실습 검증", "pending", "사람 검토"), T("게시 승인 요청(자동 게시 없음)", "blocked", "사람 승인", "승인 전 게시 불가")], owners: wown };
      if (typeof row.comment === "string") out.strategyComment = row.comment.slice(0, 2000);
      if (Array.isArray(row.sourceEvidenceIds)) out.sourceEvidenceIds = strList(row.sourceEvidenceIds, 10, 80);
      return out;
    }
    var src = ctx.source || null;
    if (gid === "publication" && src && oid === "review") {
      var pr = ctx.priorRevision, checkedText = pr ? pr.draft : src.body;
      var dc = draftChecks(checkedText);
      var lab = { pass: "통과(형식)", fail: "문제 발견", "needs-human": "사람 확인 필요", "needs-external": "외부·실제 확인 필요" };
      return { title: "선택 글 점검: " + short(src.title || src.id, 30), status: "checklist", checks: dc, sourceDraftId: src.id, sourceTitle: short(src.title || "", 200), sourceBody: src.body, sourceHash: hashText(src.body), checkedText: pr ? "revision" : "original", checkedHash: hashText(checkedText),
        body: (pr ? "점검한 글: 사전 작성 수정안(원문이 아님, 원문 " + hashText(src.body) + ")\n" + pr.draft : "점검한 글: 원문(수정하지 않음, " + hashText(src.body) + ")\n" + src.body) + "\n\n" + dc.map(function (c) { return "□ " + c.label + " — " + lab[c.state]; }).join("\n"),
        explanation: "글자 수·패턴 같은 형식 점검만 자동으로 했습니다. 사실 여부와 게시 승인은 확인되지 않았고 원문은 그대로입니다.",
        tasks: [T("점검 항목 사람이 확인: " + short(src.title || src.id, 20), "blocked", "사람 검토", "AI 확인으로 대체 불가"), T("글 속 숫자·실제 정보 외부 확인", "blocked", "외부 확인", "실세계 확인 전")], owners: findOption(findGroup(gid), oid).owners.slice() };
    }
    if (gid === "publication" && oid === "revise" && ctx.proposal) {
      var p = ctx.proposal;
      return { title: "사전 작성 수정안: " + short(src ? (src.title || src.id) : ctx.sourceDraftId, 28), status: "draft-ready", draft: p.revisionBody, sourceDraftId: ctx.sourceDraftId,
        originalBody: src ? src.body : undefined, sourceTitle: src ? short(src.title || "", 200) : undefined, sourceBody: src ? src.body : undefined, sourceHash: src ? hashText(src.body) : undefined, proposalHash: hashText(p.revisionBody), revisionLabel: "사전 작성 수정안",
        body: "사전 작성 수정안(이 앱이 새로 쓴 것이 아님, 원문은 그대로 보존):\n" + p.revisionBody,
        explanation: "분석 제안에 미리 적혀 있던 수정안을 불러왔습니다. 사실 확인과 게시 승인은 아직 되지 않았습니다.",
        tasks: [T("수정안을 원문·사실과 대조", "pending", "사람 검토"), T("게시 승인 요청(자동 게시 없음)", "blocked", "사람 승인")], owners: findOption(findGroup(gid), oid).owners.slice() };
    }
    if (gid === "publication" && oid === "revise" && src && !ctx.proposal) {
      return { title: "이 글의 준비된 수정안 없음", status: "blocked", sourceDraftId: src.id, sourceTitle: short(src.title || "", 200), sourceBody: src.body, sourceHash: hashText(src.body),
        body: "선택한 글(" + short(src.title || src.id, 30) + ")에 연결된 사전 작성 수정안이 없어 줄이지 않았습니다. 관계없는 홍보글로 대체하지 않으며 원문은 그대로입니다.",
        explanation: "수정안은 분석 제안에 미리 작성된 것만 불러옵니다.", tasks: [T("이 글의 수정안 작성 요청", "blocked", "콘텐츠 제작", "준비된 수정안 없음")], owners: findOption(findGroup(gid), oid).owners.slice() };
    }
    return generate0(gid, oid, facts, sel);
  }
  function generate0(gid, oid, facts, sel) {
    var op = findOption(findGroup(gid), oid);
    var r;
    if (gid === "route") {
      if (oid === "free-demand") {
        var steps = ["1단계 질문 만들기: 이름·연락처·사진 없이 '가게 홍보글에서 가장 막막한 부분은 무엇인가요?' 같은 한 줄 질문과 보기 3~4개를 정한다.",
          "2단계 익명 응답 받기: 공개 글이나 댓글로 질문을 올리고 응답은 개수만 센다. 성공 기준은 응답을 보기 전에 사람이 먼저 적는다.",
          "3단계 판단하기: 응답을 보고 유지·수정·중단을 사람이 정한다. 구매 의사나 결제로 해석하지 않는다."];
        r = { title: "무료 익명 수요 확인 3단계 계획", status: "proposed", body: steps.join("\n"),
          explanation: "무료·익명 질문으로 수요 신호만 확인하는 제안입니다. 아직 실행되지 않았고 구매 수요는 검증되지 않았습니다.",
          tasks: [T("수요 질문 한 줄과 보기 정하기", "pending", "콘텐츠 기획"), T("익명 응답 수집 기준을 응답 전에 적기", "pending", "조사"), T("응답 보고 유지·수정·중단 결정", "pending", "사람 승인", "자동 결정 없음")] };
      } else if (oid === "institution" || oid === "public-class" || oid === "enterprise") {
        var RP = {
          institution: { t: "기관·단체 출강 준비 계획", ck: [["대상 기관 유형과 담당자 접점 후보", "pending"], ["1회 출강 샘플 커리큘럼(시간·인원은 가정으로 표시)", "pending"], ["강사료·견적", "unknown"], ["계약·정산 절차", "unknown"], ["출강 결과 확인 방법", "unknown"]],
            tk: [["대상 기관 후보 목록 작성(출처 기록)", "pending", "조사"], ["1회 출강 샘플 커리큘럼 초안", "pending", "교육 설계"], ["강사료·견적 결정", "blocked", "사람 승인"], ["계약·정산 조건 확인", "blocked", "사람 승인"]] },
          "public-class": { t: "일반인 유료 실습반 준비 계획", ck: [["모집 대상과 선행 조건 정의", "pending"], ["실습 구성(가상 가게 실습 3단계 활용)", "pending"], ["무료 익명 수요 확인 결과", sel.route && sel.route.optionId === "free-demand" ? "pending" : "unknown"], ["가격·환불·결제", "unknown"], ["수강 결과 측정", "unknown"]],
            tk: [["모집 대상·선행 조건 정리", "pending", "교육 설계"], ["실습 구성안 작성", "pending", "실습"], ["가격·환불·결제 확정", "blocked", "사람 승인"], ["수강 결과 측정 방법 정하기", "blocked", "교육 운영"]] },
          enterprise: { t: "기업 맞춤교육 준비 계획", ck: [["대상 기업의 업무·도구 파악 질문지", "pending"], ["자료 반입·보안 범위", "unknown"], ["맞춤 실습 예시 제작", "pending"], ["성과 지표 합의", "unknown"], ["견적·계약", "unknown"]],
            tk: [["기업 업무 파악 질문지 작성", "pending", "조사"], ["맞춤 실습 예시 초안(가상 자료만)", "pending", "교육 설계"], ["자료 반입·보안 범위 합의", "blocked", "사람 승인"], ["견적·계약 조건 결정", "blocked", "사람 승인"]] } }[oid];
        var rck = RP.ck.map(function (c) { return { label: c[0], state: c[1] }; });
        r = { title: RP.t, status: "proposed", checks: rck,
          body: rck.map(function (c) { return "□ " + c.label + " — " + (c.state === "pending" ? "할 일(대기)" : "미확인"); }).join("\n"),
          explanation: "준비 계획만 만들었습니다. 가격·계약·수요는 확인되지 않았고 판매·출강 준비가 끝났다는 뜻이 아닙니다.",
          tasks: RP.tk.map(function (x) { return T(x[0], x[1], x[2], x[1] === "blocked" ? "미확정·사람 결정 필요" : ""); }) };
      } else if (oid === "course-prep") {
        var checks = [{ label: "상품 구성(무엇을 몇 회 가르치는지)", state: "unknown" }, { label: "가격", state: "unknown" }, { label: "환불 규정", state: "unknown" }, { label: "결제 수단·절차", state: "unknown" }, { label: "수강 결과 측정 방법", state: "unknown" }, { label: "선행 확인: 무료 익명 수요 확인 결과", state: sel.route && sel.route.optionId === "free-demand" ? "pending" : "unknown" }];
        r = { title: "유료 교육 준비 점검표", status: "blocked", checks: checks,
          body: checks.map(function (c) { return "□ " + c.label + " — " + (c.state === "pending" ? "계획만 있음(결과 없음)" : "미확인"); }).join("\n"),
          explanation: "상품·가격·환불·결제가 정해지지 않아 판매 준비는 막힘입니다. 이 점검표는 채워야 할 항목만 보여 줍니다.",
          tasks: [T("상품 구성 확정", "blocked", "교육 운영", "미확인"), T("가격 결정", "blocked", "사람 승인", "미확인"), T("환불 규정 작성", "blocked", "사람 승인", "미확인"), T("결제 수단 확정", "blocked", "사람 승인", "미확인")] };
      } else {
        r = { title: "경로 보류", status: "blocked", body: "경로를 진행하지 않습니다. 재개 여부는 사람이 정합니다.",
          explanation: "경로 작업을 만들지 않고 보류 기록만 남깁니다.", tasks: [T("경로 재개 여부 결정", "blocked", "운영 총괄", "사람 결정 필요")] };
      }
    } else if (gid === "deliverable") {
      if (oid === "promo") {
        var miss = missingKo(facts);
        if (miss.length) {
          r = { title: "홍보글 초안 막힘", status: "blocked", missing: miss,
            body: "초안을 만들지 않았습니다. 빠진 입력: " + miss.join(", ") + ". 입력한 사실만 사용하며 빈 항목은 지어내지 않습니다.",
            explanation: "5가지 사실이 모두 있어야 초안을 만듭니다. 현재 " + factCount(facts) + "/5개입니다.",
            tasks: [T("빠진 입력 채우기: " + miss.join(", "), "blocked", "사람(가게 정보 제공)", "입력 전에는 초안 불가")] };
        } else {
          r = { title: "가게 홍보글 초안", status: "draft-ready", draft: promoDraft(facts), facts: clone(facts),
            body: promoDraft(facts), explanation: "입력한 5가지 사실만 그대로 배치한 규칙 기반 초안입니다. 사실 확인과 게시 승인은 아직 되지 않았습니다.",
            tasks: [T("초안 5개 사실을 원본과 대조", "pending", "사람 검토"), T("게시 승인 요청(자동 게시 없음)", "blocked", "사람 승인", "승인 전 게시 불가")] };
        }
      } else if (oid === "video") {
        var vm = missingKo(facts);
        if (vm.length) {
          r = { title: "30초 대본 막힘", status: "blocked", missing: vm, body: "대본을 만들지 않았습니다. 빠진 입력: " + vm.join(", ") + ". 입력한 사실만 사용하며 지어내지 않습니다.",
            explanation: "5가지 사실이 모두 있어야 대본을 만듭니다. 현재 " + factCount(facts) + "/5개입니다.", tasks: [T("빠진 입력 채우기: " + vm.join(", "), "blocked", "사람(가게 정보 제공)")] };
        } else {
          var vs = "[0~5초] 화면: 가게 이름 자막 '" + facts.name + "'\n[5~15초] 화면: 대표 메뉴 '" + facts.menu + "', 가격 자막 '" + facts.price + "'\n[15~25초] 화면: 위치 자막 '" + facts.location + "'\n[25~30초] 화면: 영업시간 자막 '" + facts.hours + "'\n(제안 대본: 영상은 촬영·편집·렌더링되지 않았습니다. 자막은 입력한 사실만 사용)";
          r = { title: "30초 소개영상 대본(제안)", status: "proposed", draft: vs, facts: clone(facts), body: vs,
            explanation: "입력한 5가지 사실만 시간 구간에 배치한 대본입니다. 영상 파일은 만들어지지 않았고 사실 확인·게시 승인도 되지 않았습니다.",
            tasks: [T("대본 5개 사실을 원본과 대조", "pending", "사람 검토"), T("촬영·편집 담당과 도구 정하기", "blocked", "영상 기획", "미배정"), T("게시 승인 요청(자동 게시 없음)", "blocked", "사람 승인")] };
        }
      } else if (oid === "office") {
        var os = ["1단계 역할 정하기: 어떤 일을 사람이 하고 어떤 일을 AI 보조가 맡을지 업무별로 적는다.", "2단계 흐름 정하기: 입력 → 초안 → 점검 → 사람 승인 → 기록의 순서와 단계마다 담당 역할을 정한다.", "3단계 기록 연결하기: 작업·근거·그래프에 결과가 남도록 규칙을 정하고 한 가지 업무로 시험한다."];
        r = { title: "AI 오피스 구축 3단계 계획(제안)", status: "proposed", body: os.join("\n") + "\n(구축·배포는 하지 않았습니다.)",
          explanation: "구축 계획만 만들었습니다. 실제 운영 반영과 효과는 확인되지 않았습니다.",
          tasks: [T("업무별 사람·AI 역할 구분표 작성", "pending", "운영 총괄"), T("입력→승인→기록 흐름도 작성", "pending", "운영 총괄"), T("한 가지 업무로 시험 실행 계획", "pending", "실습"), T("운영 반영 승인", "blocked", "사람 승인", "승인 전 반영 불가")] };
      } else if (oid === "lesson") {
        var st = ["1단계 가상 가게 정하기: 이름·메뉴·가격·위치·영업시간 5가지를 가상으로 적는다" + (factCount(facts) === 5 ? " (입력된 사실 사용 가능)" : "") + ".",
          "2단계 초안 요청하기: 5가지 사실만 AI 도구에 붙여 넣고 '사실을 바꾸지 말고 홍보글로 정리'를 요청한다.",
          "3단계 사람이 점검하기: 초안의 숫자·이름이 입력과 같은지 직접 대조하고 고친다."];
        r = { title: "가상 가게 실습 3단계 계획", status: "proposed", body: st.join("\n"),
          explanation: "아직 실행하지 않은 실습 제안입니다. 수강 결과나 효과는 검증되지 않았습니다.",
          tasks: [T("실습 1단계 자료 준비", "pending", "교육 설계"), T("실습 2단계 안내문 작성", "pending", "실습"), T("실습 3단계 점검 기준 작성", "pending", "견제")] };
      } else {
        var q = "50+ 소상공인이 가게 홍보글을 쓸 때 가장 막히는 단계는 어디인가?";
        r = { title: "조사 과제: 홍보글 작성 막힘 단계", status: "proposed",
          body: "질문: " + q + "\n방법: 공개 게시물·댓글에서 막힘을 말한 표현을 모아 분류하고, 원문 URL과 확인 시각을 기록한다.\n분류 틀: 소재 찾기 / 문장 쓰기 / 사진 / 올리는 방법 / 기타.\n현재 결과: 수집된 자료 없음(조사 전).",
          explanation: "조사 과제만 만들었고 찾은 내용은 없습니다. 어떤 결론도 아직 말할 수 없습니다.",
          tasks: [T("공개 게시물에서 막힘 표현 수집(원문 URL 기록)", "pending", "조사"), T("분류 틀로 정리하고 확인 못 한 것 표시", "pending", "조사")] };
      }
    } else {
      var promo = sel.deliverable && sel.deliverable.optionId === "promo" && sel.deliverable.result && sel.deliverable.result.draft ? sel.deliverable.result : null;
      if (oid === "review") {
        var ck = [{ label: "이름·메뉴·가격·위치·영업시간이 제공된 사실과 같다", state: promo ? "needs-human" : "blocked" },
          { label: "가격·영업시간이 현재 실제와 같다(외부 확인)", state: "needs-external" },
          { label: "효과·보장·최고 같은 단정 표현이 없다", state: "needs-human" },
          { label: "개인정보·타인 사진이 없다", state: "needs-human" },
          { label: "게시 승인(사람)", state: "needs-human" }];
        r = { title: "게시 전 점검표", status: "checklist", checks: ck,
          body: (promo ? "점검 대상 초안:\n" + promo.draft + "\n\n" : "점검할 홍보글 초안이 아직 없습니다(산출물에서 '홍보글 초안'을 먼저 만들 수 있습니다).\n\n") + ck.map(function (c) { return "□ " + c.label + " — " + ({ "needs-human": "사람 확인 필요", "needs-external": "외부 확인 필요", blocked: "초안 없음" })[c.state]; }).join("\n"),
          explanation: "점검표만 만들었고 모든 항목은 아직 확인되지 않았습니다. 사람과 외부 확인이 끝나기 전에는 게시하지 않습니다.",
          tasks: [T("점검표 항목을 사람이 확인", "blocked", "사람 검토", "AI 확인으로 대체 불가"), T("가격·영업시간 외부 확인", "blocked", "외부 확인", "실세계 확인 전")] };
      } else if (oid === "series") {
        var sk = [{ label: "시리즈 주제 범위(한 가지 주제로 한정)", state: "needs-human" }, { label: "편수 상한과 기간", state: "needs-human" }, { label: "편마다 사전 승인 범위(무엇을 바꾸면 다시 승인받는지)", state: "needs-human" }, { label: "중단 조건(오류·민원·성과 부진 시)", state: "needs-human" }, { label: "게시 간격 보호와 계정 최근 게시 확인", state: "needs-external" }];
        r = { title: "승인 시리즈 범위·승인 점검표", status: "checklist", checks: sk,
          body: sk.map(function (c) { return "□ " + c.label + " — " + (c.state === "needs-external" ? "외부 확인 필요" : "사람 결정 필요"); }).join("\n") + "\n(자동 게시는 설정되지 않았습니다.)",
          explanation: "시리즈를 자동으로 내보내는 설정이 아니라 범위와 승인 규칙을 정하기 위한 점검표입니다. 승인 상태는 바뀌지 않습니다.",
          tasks: [T("시리즈 범위·편수 상한 승인", "blocked", "사람 승인", "승인 전 자동 게시 불가"), T("편별 승인 규칙 등록", "blocked", "운영 총괄", "승인 후 적용")] };
      } else if (oid === "revise") {
        if (!promo) {
          r = { title: "줄일 홍보글 없음", status: "blocked", body: "현재 산출물이 '홍보글 초안'이 아니거나 초안이 만들어지지 않아 줄일 수 없습니다. 산출물에서 홍보글 초안을 먼저 완성하세요.",
            explanation: "없는 글을 새로 지어내지 않습니다.", tasks: [T("홍보글 초안 먼저 완성", "blocked", "콘텐츠 제작")] };
        } else {
          var sh = promoShort(promo.facts);
          r = { title: "줄인 홍보글", status: "draft-ready", draft: sh, facts: clone(promo.facts),
            body: sh, explanation: "기존 초안 " + promo.draft.length + "자를 같은 사실로 " + sh.length + "자로 줄였습니다. 새 사실은 더하지 않았습니다.",
            tasks: [T("줄인 글을 사실과 다시 대조", "pending", "사람 검토"), T("게시 승인 요청(자동 게시 없음)", "blocked", "사람 승인")] };
        }
      } else {
        r = { title: "게시 보류", status: "blocked", body: "발행 담당 작업을 막힘으로 둡니다. 실제 게시나 SNS 승인은 이 앱이 바꾸지 않습니다.",
          explanation: "게시는 사람이 별도로 결정해야 합니다.", tasks: [T("발행 담당: 사람의 게시 재개 결정 대기", "blocked", "발행 담당", "승인 없이 발행 불가")] };
      }
    }
    r.owners = op.owners.slice();
    return r;
  }

  /* ---------- 오버레이 재구성 ---------- */
  function isWb(id) { return typeof id === "string" && id.indexOf("wb-") === 0; }
  function ensureArr(o, k) { if (!Array.isArray(o[k])) o[k] = []; return o[k]; }
  function pushU(arr, objs) { objs.forEach(function (o) { if (arr.some(function (x) { return x && x.id === o.id; })) throw err(409, "기존 항목과 ID가 겹쳐 덮어쓰지 않았습니다: " + o.id); arr.push(o); }); }
  function stripOverlay(state) {
    if (Array.isArray(state.tasks)) state.tasks = state.tasks.filter(function (t) { return !(t && t.dwbOwned === true); });
    if (Array.isArray(state.evidence)) state.evidence = state.evidence.filter(function (t) { return !(t && t.dwbOwned === true); });
    ["knowledgeGraph", "contextGraph"].forEach(function (k) {
      var g = state[k];
      if (!g || typeof g !== "object") return;
      if (Array.isArray(g.nodes)) g.nodes = g.nodes.filter(function (n) { return !(n && n.dwbOwned === true); });
      if (Array.isArray(g.edges)) g.edges = g.edges.filter(function (e) { return !(e && e.dwbOwned === true); });
    });
  }
  function short(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function artType(gid, oid, r) {
    if (r.status === "blocked") return "blocked";
    if (gid === "writing") return "content";
    if (oid === "review" || oid === "series") return "gate";
    if (oid === "office") return "tool";
    if (oid === "video") return "content";
    if (gid === "route") return "experiment";
    if (oid === "promo" || oid === "revise") return "content";
    if (oid === "lesson") return "exercise";
    return "hypothesis";
  }
  var ANCHORS = { kg: { writing: "post", route: "course", deliverable: { promo: "topic", revise: "topic", video: "topic", office: "aside", lesson: "lab", research: "source" }, publication: "post" },
    cg: { writing: "choice", route: "unknown", deliverable: "choice", publication: "gate" } };
  function anchorId(kind, gid, oid) { var a = ANCHORS[kind][gid]; return typeof a === "object" ? a[oid] : a; }
  function rebuild(state) {
    var wb = state.workbench;
    stripOverlay(state);
    var latestG = wb.latest ? wb.latest.groupId : null;
    var any = GROUP_ORDER.some(function (g) { return wb.selections[g]; });
    if (!any) return state;
    var tasks = ensureArr(state, "tasks"), evid = ensureArr(state, "evidence");
    var kg = state.knowledgeGraph && typeof state.knowledgeGraph === "object" ? state.knowledgeGraph : (state.knowledgeGraph = {});
    var cg = state.contextGraph && typeof state.contextGraph === "object" ? state.contextGraph : (state.contextGraph = {});
    ensureArr(kg, "nodes"); ensureArr(kg, "edges"); ensureArr(cg, "nodes"); ensureArr(cg, "edges");
    function hasNode(g, id) { return !!id && g.nodes.some(function (n) { return n.id === id; }); }
    var modeKo = wb.mode === "demo" ? "공개 체험(브라우저 내)" : "로컬 파일럿";
    GROUP_ORDER.forEach(function (gid) {
      var s = wb.selections[gid]; if (!s) return;
      var r = s.result, oid = s.optionId, op = findOption(findGroup(gid), oid), lat = gid === latestG;
      var evId = "wb-ev-" + gid;
      pushU(evid, [{ dwbOwned: true, id: evId, kind: "rule-based-generation", status: "proposal", dwbGroup: gid,
        claim: "결정 워크벤치 [" + findGroup(gid).label + " / " + op.label + "] 규칙 기반 생성 결과: " + r.title + " (" + r.status + ")",
        source: "decision-engine 규칙 기반 생성·" + modeKo + " · LLM 실행 아님 · 실세계 검증 아님", observedAt: s.at || null, sourceEvidenceIds: r.sourceEvidenceIds || undefined }]);
      var taskIds = [];
      r.tasks.forEach(function (t, i) {
        var tid = "wb-task-" + gid + "-" + (i + 1);
        taskIds.push({ id: tid, t: t });
        pushU(tasks, [{ dwbOwned: true, id: tid, title: t.title, status: t.status === "blocked" ? "blocked" : "pending", agentIds: [], ownerRole: t.ownerRole,
          evidenceIds: [evId], note: (t.note ? t.note + " · " : "") + "결정 워크벤치 생성·실행 전", dwbGroup: gid, dwbOption: oid }]);
      });
      var atype = artType(gid, oid, r);
      function node(id, label, type) { var n = { dwbOwned: true, id: id, label: short(label, 22), type: type, evidenceIds: [evId], dwbGroup: gid, dwbOption: oid }; if (lat) n.dwbLatest = true; return n; }
      function edge(g, a, b, label) { var e = { dwbOwned: true, from: a, to: b, label: label, dwbGroup: gid }; if (lat) e.dwbLatest = true; g.edges.push(e); }
      // 지식그래프: 선택 → 산출물 → 작업
      var kc = "wb-kg-" + gid + "-choice", ka = "wb-kg-" + gid + "-artifact";
      pushU(kg.nodes, [node(kc, op.label, "decision"), node(ka, r.title, atype)]);
      edge(kg, kc, ka, r.status === "blocked" ? "막힌 결과" : "선택 결과");
      taskIds.forEach(function (x, i) { var id = "wb-kg-" + gid + "-task-" + (i + 1); pushU(kg.nodes, [node(id, x.t.title, x.t.status === "blocked" ? "blocked" : "gate")]); edge(kg, ka, id, x.t.status === "blocked" ? "막힌 작업" : "다음 작업"); });
      var ak = anchorId("kg", gid, oid); if (gid === "writing" && !hasNode(kg, ak)) ak = "topic"; if (hasNode(kg, ak)) edge(kg, ak, kc, "선택 연결");
      // 컨텍스트그래프: 입력 → 결정 → 결과 → 다음 작업
      var inLabel = s.sourceDraftId ? "선택 글 " + s.sourceDraftId : gid === "writing" ? "전략 사전 작성본" : gid === "deliverable" ? "제공 사실 " + factCount(s.facts || {}) + "/5" : gid === "publication" ? "현재 초안 " + (wb.selections.deliverable && wb.selections.deliverable.result.draft ? "있음" : "없음") : "현재 근거·미확인";
      var ci = "wb-cg-" + gid + "-input", cd = "wb-cg-" + gid + "-decision", cr = "wb-cg-" + gid + "-result";
      pushU(cg.nodes, [node(ci, inLabel, "input"), node(cd, op.label, "decision"), node(cr, r.title, r.status === "blocked" ? "blocked" : oid === "review" ? "gate" : "outcome")]);
      edge(cg, ci, cd, "선택 반영"); edge(cg, cd, cr, "규칙 기반 생성");
      taskIds.forEach(function (x, i) { var id = "wb-cg-" + gid + "-task-" + (i + 1); pushU(cg.nodes, [node(id, x.t.title, x.t.status === "blocked" ? "blocked" : "gate")]); edge(cg, cr, id, x.t.status === "blocked" ? "막힘" : "다음 작업"); });
      var ac = anchorId("cg", gid, oid); if (hasNode(cg, ac)) edge(cg, ac, ci, "맥락 연결");
    });
    return state;
  }

  function idMap(arr, pred) { var m = {}; (arr || []).forEach(function (x) { if (x && x.dwbOwned === true) m[x.id] = JSON.stringify(x); }); return m; }
  function snap(state) {
    return { tasks: idMap(state.tasks, isWb), evidence: idMap(state.evidence, isWb),
      kgNodes: idMap(state.knowledgeGraph && state.knowledgeGraph.nodes, isWb), cgNodes: idMap(state.contextGraph && state.contextGraph.nodes, isWb) };
  }
  function diff(a, b) {
    var out = {};
    Object.keys(a).forEach(function (k) {
      var added = [], removed = [], updated = [];
      Object.keys(b[k]).forEach(function (id) { if (!(id in a[k])) added.push(id); else if (a[k][id] !== b[k][id]) updated.push(id); });
      Object.keys(a[k]).forEach(function (id) { if (!(id in b[k])) removed.push(id); });
      out[k] = { added: added, removed: removed, updated: updated };
    });
    return out;
  }

  /* ---------- 공통 ---------- */
  function fingerprint(kind, payload) {
    var o = { kind: kind };
    if (kind === "run") { o.groupId = payload.groupId; o.optionId = payload.optionId; o.facts = cleanFacts(payload.facts); o.sourceDraftId = payload.sourceDraftId == null ? null : payload.sourceDraftId; }
    return JSON.stringify(o);
  }
  function checkReq(wb, payload, kind) {
    if (!payload || typeof payload !== "object") throw err(400, "요청 본문이 없습니다.");
    var id = payload.requestId;
    if (typeof id !== "string" || !/^[A-Za-z0-9_.:\-]{1,80}$/.test(id)) throw err(400, "requestId가 필요합니다(영문·숫자·_.:- 80자 이내).");
    var fp = fingerprint(kind, payload);
    for (var i = 0; i < wb.requests.length; i++) if (wb.requests[i].requestId === id) {
      if (wb.requests[i].kind !== kind) throw err(409, "같은 requestId가 다른 작업에 이미 쓰였습니다.");
      if (wb.requests[i].fp && wb.requests[i].fp !== fp) throw err(409, "같은 requestId로 내용이 다른 요청이 들어왔습니다. 새 requestId를 사용하세요.");
      return wb.requests[i];
    }
    if (payload.expectedRevision != null) {
      if (!Number.isInteger(payload.expectedRevision)) throw err(400, "expectedRevision은 정수여야 합니다.");
      if (payload.expectedRevision !== wb.revision) throw err(409, "다른 곳에서 먼저 바뀌었습니다(현재 개정 " + wb.revision + "). 새로고침 후 다시 시도하세요.");
    }
    return null;
  }
  function start(state) {
    if (!state || typeof state !== "object" || Array.isArray(state)) throw err(400, "state가 올바르지 않습니다.");
    var next = clone(state);
    next.workbench = normWb(next.workbench);
    return next;
  }
  function finish(next, kind, payload, result, before) {
    var wb = next.workbench;
    wb.revision += 1;
    result.id = "wb-run-" + wb.revision;
    result.revision = wb.revision;
    rebuild(next);
    result.changed = diff(before, snap(next));
    wb.requests.push({ requestId: payload.requestId, kind: kind, fp: fingerprint(kind, payload), result: clone(result) });
    wb.requests = wb.requests.slice(-REQ_CAP);
    return { state: next, result: result };
  }
  function dupReturn(state, hit) { var s = start(state); return { state: s, result: clone(hit.result), duplicate: true }; }

  function run(state, payload, opts) {
    var mode = opts && opts.mode === "demo" ? "demo" : "local";
    var next = start(state), wb = next.workbench;
    var hit = checkReq(wb, payload, "run"); if (hit) return dupReturn(state, hit);
    var g = findGroup(payload.groupId); if (!g) throw err(400, "알 수 없는 groupId");
    var op = findOption(g, payload.optionId); if (!op) throw err(400, "알 수 없는 optionId");
    var facts = cleanFacts(payload.facts);
    var before = snap(next), beforeChoices = choicesOf(wb.selections);
    var hist = { kind: "run", revision: wb.revision + 1, at: nowIso(), groupId: g.id, optionId: op.id, sourceDraftId: payload.sourceDraftId || undefined, before: beforeChoices, undone: false,
      _sel: clone(wb.selections), _latest: clone(wb.latest), _facts: clone(wb.facts), _mode: wb.mode };
    var sid = payload.sourceDraftId, ctx = {};
    if (sid != null) {
      if (typeof sid !== "string" || !/^[A-Za-z0-9_.:\-]{1,80}$/.test(sid)) throw err(400, "sourceDraftId가 올바르지 않습니다.");
      if (g.id !== "publication") sid = null;
    }
    if (sid) {
      ctx.sourceDraftId = sid;
      ctx.source = (Array.isArray(state.drafts) ? state.drafts : []).filter(function (d) { return d && d.id === sid; })[0] || null;
      if (!ctx.source) throw err(400, "선택한 글(sourceDraftId)을 찾을 수 없습니다.");
      if (typeof ctx.source.body !== "string" || !ctx.source.body) throw err(400, "선택한 글에 본문이 없습니다.");
      var pm = (Array.isArray(state.analysisProposals) ? state.analysisProposals : []).filter(function (p) { return p && (p.sourceDraftId === sid || p.draftId === sid) && typeof p.revisionBody === "string" && p.revisionBody.trim(); });
      var uniq = pm.map(function (p) { return p.revisionBody.trim(); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
      if (uniq.length > 1) throw err(409, "같은 글에 서로 다른 수정안이 여러 개라 어떤 것을 쓸지 정할 수 없습니다.");
      if (uniq.length === 1 && uniq[0].length > 5000) throw err(400, "수정안이 너무 깁니다(5000자 초과).");
      ctx.proposal = uniq.length ? { sourceDraftId: sid, revisionBody: uniq[0] } : null;
      var ps = wb.selections.publication;
      ctx.priorRevision = ps && ps.optionId === "revise" && ps.sourceDraftId === sid && ps.result && ps.result.revisionLabel && typeof ps.result.draft === "string" ? ps.result : null;
    }
    if (g.id === "writing") ctx.writingStrategies = Array.isArray(state.writingStrategies) ? state.writingStrategies : [];
    var r = generate(g.id, op.id, facts, wb.selections, ctx);
    if (sid) r.sourceDraftId = sid;
    r.groupId = g.id; r.optionId = op.id; r.mode = mode; r.nextTasks = []; r.at = hist.at;
    r.scope = mode === "demo" ? "내 브라우저 체험 · 운영 원본 미변경 · 규칙 기반 생성" : "로컬 파일럿 · 규칙 기반 생성(LLM 실행·실세계 검증 아님)";
    wb.selections[g.id] = { optionId: op.id, facts: facts, result: clone(r), at: hist.at };
    if (sid) wb.selections[g.id].sourceDraftId = sid;
    wb.latest = { groupId: g.id, optionId: op.id, at: hist.at };
    wb.facts = facts; wb.mode = mode;
    hist.after = choicesOf(wb.selections); r.before = beforeChoices; r.after = hist.after;
    var out = finish(next, "run", payload, r, before);
    out.result.nextTasks = next.tasks.filter(function (t) { return t.dwbOwned === true && t.dwbGroup === g.id; }).map(function (t) { return { id: t.id, title: t.title, status: t.status, ownerRole: t.ownerRole }; });
    // requests에 저장된 사본도 nextTasks 반영
    wb.requests[wb.requests.length - 1].result = clone(out.result);
    wb.selections[g.id].result = clone(out.result);
    rebuild(next);
    hist.resultId = out.result.id;
    wb.runs.push(clone(out.result)); wb.runs = wb.runs.slice(-CAP);
    wb.history.push(hist); wb.history = wb.history.slice(-CAP);
    return out;
  }

  function undo(state, payload) {
    var next = start(state), wb = next.workbench;
    var hit = checkReq(wb, payload, "undo"); if (hit) return dupReturn(state, hit);
    var idx = -1;
    for (var i = wb.history.length - 1; i >= 0; i--) if (wb.history[i].kind === "run" && !wb.history[i].undone && wb.history[i]._sel) { idx = i; break; }
    if (idx < 0) throw err(409, "되돌릴 선택이 없습니다.");
    var h = wb.history[idx], before = snap(next), beforeChoices = choicesOf(wb.selections);
    wb.selections = normWb({ selections: h._sel }).selections;
    wb.latest = h._latest && wb.selections[h._latest.groupId] ? clone(h._latest) : null;
    wb.facts = h._facts || {}; if (h._mode) wb.mode = h._mode;
    h.undone = true;
    var after = choicesOf(wb.selections);
    var lines = GROUP_ORDER.map(function (g) { return findGroup(g).label + ": " + choiceLabel(g, beforeChoices[g]) + " → " + choiceLabel(g, after[g]); });
    var r = { groupId: h.groupId, optionId: h.optionId, title: "되돌림: " + choiceLabel(h.groupId, h.optionId), status: "reverted", body: lines.join("\n"),
      explanation: "직전 선택을 취소하고 이전 선택 상태로 작업·그래프를 다시 만들었습니다.", nextTasks: [], before: beforeChoices, after: after, at: nowIso() };
    var out = finish(next, "undo", payload, r, before);
    wb.history.push({ kind: "undo", revision: wb.revision, at: r.at, groupId: h.groupId, optionId: h.optionId, before: beforeChoices, after: after, undone: false, resultId: r.id });
    wb.history = wb.history.slice(-CAP);
    wb.runs.push(clone(out.result)); wb.runs = wb.runs.slice(-CAP);
    return out;
  }

  function reset(state, payload) {
    var next = start(state), wb = next.workbench;
    var hit = checkReq(wb, payload, "reset"); if (hit) return dupReturn(state, hit);
    var before = snap(next), beforeChoices = choicesOf(wb.selections);
    wb.selections = {}; wb.latest = null; wb.facts = {}; wb.runs = []; wb.history = []; delete wb.mode;
    var r = { groupId: null, optionId: null, title: "워크벤치 초기화", status: "reverted",
      body: "워크벤치가 만든 작업·근거·그래프 노드만 지웠습니다. 기존 작업·근거·그래프와 SNS 승인·게시물 정보는 그대로입니다.",
      explanation: "초기화 대상은 'wb-' 접두사 오버레이뿐입니다.", nextTasks: [], before: beforeChoices, after: choicesOf({}), at: nowIso() };
    return finish(next, "reset", payload, r, before);
  }

  function hydrate(base, workbench) {
    var next = clone(base);
    if (!next || typeof next !== "object" || Array.isArray(next)) throw err(400, "base state가 올바르지 않습니다.");
    if (workbench == null) return next;
    if (typeof workbench !== "object" || Array.isArray(workbench)) throw err(400, "workbench가 올바르지 않습니다.");
    if (JSON.stringify(workbench).length > 400000) throw err(400, "workbench가 너무 큽니다.");
    next.workbench = normWb(workbench);
    return rebuild(next);
  }

  return { VERSION: VERSION, FACT_KEYS: FACT_KEYS, FACT_LABELS: FACT_KO, DEMO_FACTS: DEMO_FACTS, GROUP_ORDER: GROUP_ORDER,
    catalogue: catalogue, run: run, undo: undo, reset: reset, hydrate: hydrate };
});
