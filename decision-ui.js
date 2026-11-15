/* AI Office 결정 워크벤치 UI. index.html의 전역(h, S, tab, render, pub, dt, pill, copyText)을 사용한다.
 * 엔진(window.OfficeDecisions)이 먼저 로드되어야 한다. 외부 라이브러리·네트워크 없음(로컬 모드는 같은 출처 /api/workbench/* 만 호출). */
var dwbUI = { activeGroup:"route",pick: {}, facts: { name: "", menu: "", price: "", location: "", hours: "" }, sourceDraftId: "", busy: false,
  msg: "", msgErr: false, warn: "", results: [], focus: { kg: false, cg: false }, confirmReset: false };
var dwbMem = null, DWB_KEY = "aiOfficeWorkbench.v1";
(function () {
  if (typeof document === "undefined" || document.getElementById("dwb-style")) return;
  var st = document.createElement("style"); st.id = "dwb-style";
  st.textContent = ".dwb *{box-sizing:border-box;min-width:0}.dwb{max-width:100%}.dwb .opt{display:block;border:2px solid var(--ink);border-radius:10px;padding:8px 10px;margin:6px 0;background:#fff;cursor:pointer;overflow-wrap:anywhere}" +
    ".dwb .opt.on{background:var(--amber2);box-shadow:3px 3px 0 var(--ink)}.dwb .opt:focus-within{outline:3px solid var(--teal2);outline-offset:2px}.dwb .opt input{margin-right:8px}" +
    ".dwb .fgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.dwb label.f{display:block;font-size:12.5px;font-weight:700}" +
    ".dwb input[type=text],.dwb select{width:100%;border:2px solid var(--ink);border-radius:8px;padding:8px;font:inherit;background:#fff;color:var(--ink);margin-top:3px}" +
    ".dwb pre.out{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;background:#fff;border:2px solid var(--ink);border-radius:8px;padding:10px;font:inherit;margin:8px 0}" +
    ".dwb .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.dwb .tl{border-left:4px solid var(--teal);padding:4px 10px;margin:6px 0;overflow-wrap:anywhere}" +
    ".dwb .warnbox{background:var(--amber2);border:2px solid var(--amber);border-radius:8px;padding:8px 10px;margin:8px 0;overflow-wrap:anywhere}" +
    ".dwb .ck{overflow-wrap:anywhere;margin:3px 0;font-size:13.5px}.dwbctl{overflow-wrap:anywhere}.dwbctl .row{margin:6px 0}";
  document.head.appendChild(st);
})();

function dwbE() { return window.OfficeDecisions; }
function dwbWb() { return (S && S.workbench) || null; }
function dwbMode() { return pub() ? "demo" : "local"; }
function dwbSig() { var w = dwbWb(); return JSON.stringify([w ? w.revision : 0, dwbUI.pick, dwbUI.sourceDraftId, dwbUI.msg, dwbUI.results.length, dwbUI.focus, dwbUI.busy, dwbUI.confirmReset]); }
function dwbRefresh() { if (typeof forceView !== "undefined") forceView = true; if (typeof viewSig !== "undefined") viewSig = null; render(); }
function dwbRid() { try { if (window.crypto && crypto.randomUUID) return "wb-" + crypto.randomUUID(); } catch (e) {} return "wb-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10); }
var DWB_ST = { "draft-ready": "초안 완료·미승인", proposed: "제안·미실행", blocked: "막힘", checklist: "점검표·미확인", reverted: "되돌림" };
var DWB_CK = { pass: "통과(형식)", fail: "문제", "needs-human": "사람 확인", "needs-external": "외부 확인", blocked: "불가", unknown: "미확인", pending: "계획만" };
function dwbPill(s) { return h("span", { class: "pill" + (s === "blocked" ? " s-blocked" : "") }, DWB_ST[s] || s); }
function dwbCat() { return dwbE().catalogue(); }
function dwbOpt(gid, oid) { var g = dwbCat().filter(function (x) { return x.id === gid; })[0]; return g ? g.options.filter(function (o) { return o.id === oid; })[0] : null; }

/* ---- 저장/복원 (공개 모드: workbench만 localStorage) ---- */
function dwbPersistLocal(wb) {
  dwbMem = wb ? JSON.parse(JSON.stringify(wb)) : null;
  try { if (wb) localStorage.setItem(DWB_KEY, JSON.stringify(wb)); else localStorage.removeItem(DWB_KEY); dwbUI.warn = ""; return true; }
  catch (e) { dwbUI.warn = "이 브라우저가 저장을 막아 새로고침하면 체험 결과가 사라집니다. 지금 화면의 결과는 유지됩니다."; return false; }
}
function restoreDecisionWorkbench(base) {
  if (!base || !window.OfficeDecisions) return base;
  if(base.publicReadOnly!==true&&window.OFFICE_PUBLIC_READONLY!==true)return base;
  var wb = null;
  try { var raw = localStorage.getItem(DWB_KEY); if (raw) wb = JSON.parse(raw); } catch (e) {}
  if (!wb) wb = dwbMem;
  if (!wb) return base;
  try { return dwbE().hydrate(base, wb); } catch (e) { return base; }
}

/* ---- 실행 ---- */
function dwbCall(kind, payload) {
  payload.requestId = dwbRid();
  var w = dwbWb(); payload.expectedRevision = w ? w.revision : 0;
  if (pub()) {
    return new Promise(function (ok, no) {
      try {
        var r = dwbE()[kind](S, payload, { mode: "demo" });
        S = r.state; dwbPersistLocal(S.workbench); ok(r.result);
      } catch (e) { no(e); }
    });
  }
  return fetch("/api/workbench/" + kind, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
    .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok || !j || j.ok !== true || !j.state || !j.result) { var e = new Error((j && j.error) || "HTTP " + r.status); e.status = r.status; throw e; }
      S = j.state; return j.result; }); });
}
function dwbFail(e) {
  var m = String((e && e.message) || e);
  dwbUI.busy = false; dwbUI.msgErr = true;
  if (e && e.status === 409) { dwbUI.msg = "다른 곳에서 먼저 바뀌었습니다. 최신 상태를 다시 불러왔으니 선택을 확인하고 다시 실행하세요. (" + m + ")"; if (!pub() && typeof load === "function") { load(); } }
  else dwbUI.msg = (pub() ? "체험 실행 실패: " : "서버 저장 실패, 결과로 인정하지 않았습니다: ") + m;
  dwbRefresh();
}
function dwbTargets() {
  var w = dwbWb(), out = [], f = dwbUI.facts;
  dwbE().GROUP_ORDER.forEach(function (gid) {
    var p = dwbUI.pick[gid]; if (!p) return;
    var s = w && w.selections && w.selections[gid];
    var changed = !s || s.optionId !== p || (gid === "deliverable" && JSON.stringify(s.facts || {}) !== JSON.stringify(dwbFactsClean())) || (gid === "publication" && (s.sourceDraftId || "") !== (dwbUI.sourceDraftId || ""));
    if (changed) out.push(gid);
  });
  return out;
}
function dwbFactsClean() { var o = {}; dwbE().FACT_KEYS.forEach(function (k) { o[k] = String(dwbUI.facts[k] || "").replace(/\s+/g, " ").trim().slice(0, 80); }); return o; }
function dwbRun() {
  var targets = dwbTargets(); if (!targets.length || dwbUI.busy) return;
  dwbUI.busy = true; dwbUI.msg = "실행 중…"; dwbUI.msgErr = false; dwbUI.results = []; dwbUI.confirmReset = false; dwbRefresh();
  var chain = Promise.resolve();
  targets.forEach(function (gid) {
    chain = chain.then(function () {
      var p = { groupId: gid, optionId: dwbUI.pick[gid], facts: dwbFactsClean() };
      if (gid === "publication" && dwbUI.sourceDraftId) p.sourceDraftId = dwbUI.sourceDraftId;
      return dwbCall("run", p).then(function (r) { dwbUI.results.push(r); });
    });
  });
  chain.then(function () {
    dwbUI.busy = false; dwbUI.msgErr = false;
    dwbUI.msg = pub() ? "체험 결과를 만들었습니다. 내 브라우저에서만 바뀌고 운영 원본은 그대로입니다." : "결과를 서버에 저장했습니다.";
    dwbRefresh();setTimeout(function(){var el=document.querySelector("[data-dwb-result]");if(el)el.scrollIntoView({block:"start",behavior:"smooth"});},20);
  }).catch(dwbFail);
}
function dwbUndo() {
  if (dwbUI.busy) return; dwbUI.busy = true; dwbUI.confirmReset = false; dwbUI.msg = "되돌리는 중…"; dwbUI.msgErr = false; dwbRefresh();
  dwbCall("undo", {}).then(function (r) { dwbUI.busy = false; dwbUI.results = [r]; dwbUI.pick = {}; dwbUI.msg = "직전 선택을 되돌렸습니다."; dwbUI.msgErr = false; dwbRefresh(); }).catch(dwbFail);
}
function dwbReset() {
  if (!dwbUI.confirmReset) { dwbUI.confirmReset = true; dwbRefresh(); return; }
  dwbUI.busy = true; dwbUI.confirmReset = false; dwbUI.msg = "초기화 중…"; dwbRefresh();
  dwbCall("reset", {}).then(function (r) { dwbUI.busy = false; dwbUI.results = [r]; dwbUI.pick = {}; dwbUI.msg = "워크벤치 오버레이만 초기화했습니다."; dwbUI.msgErr = false; dwbRefresh(); }).catch(dwbFail);
}
function openDecisionWorkbench(groupId, optionId, sourceDraftId) {
  if (groupId && optionId){dwbUI.pick[groupId] = optionId;dwbUI.activeGroup=groupId;}
  dwbUI.sourceDraftId = sourceDraftId||"";
  dwbUI.msg = ""; dwbUI.msgErr = false; tab = "decide"; dwbRefresh(); window.scrollTo(0, 0);
}
function dwbGo(kind) { dwbUI.focus[kind] = true; tab = kind; dwbRefresh(); window.scrollTo(0, 0); }

/* ---- 화면 조각 ---- */
function dwbReport() {
  var snaps = ((S && S.snapshots) || []).filter(function (x) { return x && x.metrics; }), sn = snaps[snaps.length - 1];
  var live = (typeof evById === "function") ? evById("live-1") : null;
  var tasks = (S && S.tasks) || [], c = { pending: 0, blocked: 0, completed: 0 };
  tasks.forEach(function (t) { if (c[t.status] != null) c[t.status]++; });
  var box = h("div", { class: "card" }, [h("h2", null, "오늘 보고 (기존 지표)")]);
  var g = h("div", { class: "grid g3" });
  if (sn) {
    var m = sn.metrics;
    [["조회", m.views], ["조회한 사람", m.viewers], ["순팔로워", m.netFollowers], ["프로필 클릭", m.profileClicks]].forEach(function (x) { g.appendChild(h("div", { class: "kpi" }, [h("div", { class: "v" }, typeof fmt === "function" ? fmt(x[1]) : x[1]), h("div", { class: "l" }, x[0])])); });
    box.appendChild(g);
    box.appendChild(h("p", { class: "small" }, "관측 기준: " + (sn.scope || "") + " " + (sn.periodStart || "") + " ~ " + (sn.periodEnd || "") + " · 관측시각 " + (sn.observedAt ? dt(sn.observedAt) : "미확인") + ". 매출·구매 수치는 없습니다(미확인)."));
  } else box.appendChild(h("p", { class: "small" }, "표시할 성과 스냅샷이 없습니다(미확인)."));
  if (live) box.appendChild(h("p", { class: "small" }, "브라우저 관측 " + live.id + ": " + live.claim + " (" + dt(live.observedAt) + ")"));
  box.appendChild(h("p", { class: "small" }, "작업 현황(실제 state): 대기 " + c.pending + " · 막힘 " + c.blocked + " · 완료 " + c.completed + " / 게시물 " + (((S && S.posts) || []).length) + "건 / 승인 방식 " + ((S && S.governance && S.governance.mode) || "미확인")));
  return box;
}
function dwbPreview(el) {
  el.textContent = "";
  var f = dwbFactsClean(), w = dwbWb(), any = false;
  dwbE().GROUP_ORDER.forEach(function (gid) {
    var p = dwbUI.pick[gid]; if (!p) return; any = true;
    var o = dwbOpt(gid, p), line = [h("b", null, o.label + ": "), o.consequence];
    var miss = dwbE().FACT_KEYS.filter(function (k) { return !f[k]; }).map(function (k) { return dwbE().FACT_LABELS[k]; });
    if (gid === "deliverable" && p === "promo" && miss.length) line.push(h("div", { class: "err" }, "예상: 막힘. 빠진 입력 " + miss.join(", ")));
    if (gid === "publication" && p === "revise") {
      var dp = dwbUI.pick.deliverable || (w && w.selections && w.selections.deliverable && w.selections.deliverable.optionId);
      var proposal = dwbUI.sourceDraftId && ((S && S.analysisProposals) || []).some(function (x) { return (x.sourceDraftId === dwbUI.sourceDraftId || x.draftId === dwbUI.sourceDraftId) && x.revisionBody; });
      if (!proposal && dp !== "promo") line.push(h("div", { class: "err" }, "예상: 막힘. 줄일 홍보글 초안이 없습니다."));
    }
    el.appendChild(h("div", { class: "tl" }, line.concat([h("div", { class: "small" }, "담당 역할: " + o.owners.join(", "))])));
  });
  if (!any) el.appendChild(h("p", { class: "small" }, "선택지를 고르면 실행 전에 예상 효과가 여기에 표시됩니다. 아무것도 자동 실행되지 않습니다."));
}
function dwbSelectors(prevEl,runBtn){
 var w=dwbWb(),wrap=h("div"),steps=h("div",{class:"row","aria-label":"결정 단계"});
 dwbCat().forEach(function(g){steps.appendChild(h("button",{class:"btn"+(dwbUI.activeGroup===g.id?"":" alt"),type:"button","aria-pressed":dwbUI.activeGroup===g.id?"true":"false",on:{click:function(){dwbUI.activeGroup=g.id;dwbRefresh();}}},g.label+(dwbUI.pick[g.id]?" · 선택됨":"")));});wrap.appendChild(steps);
 var g=dwbCat().find(function(x){return x.id===dwbUI.activeGroup;})||dwbCat()[0];
 var card=h("fieldset",{class:"card",style:"min-inline-size:0"},h("legend",null,h("b",null,g.question)));
 var active=w&&w.selections&&w.selections[g.id]&&w.selections[g.id].optionId;
 var primary={route:['institution','public-class','enterprise'],deliverable:['promo','video','office'],publication:['review','series','hold'],writing:['followup','empathy','build-log']}[g.id];
 var extra=h('details'),extraCount=0;extra.appendChild(h('summary',null,'추가 선택 펼치기'));
 g.options.forEach(function(o){
 var id='dwb-'+g.id+'-'+o.id,inp=h('input',{type:'radio',name:'dwb-'+g.id,id:id,value:o.id});if(dwbUI.pick[g.id]===o.id)inp.checked=true;
 var lab=h('label',{class:'opt'+(dwbUI.pick[g.id]===o.id?' on':''),for:id},[inp,h('b',null,o.label),active===o.id?h('span',{class:'pill'},'현재 적용 중'):null,h('div',{class:'small'},o.consequence),h('div',{class:'small'},'담당: '+o.owners.join(', '))]);
 inp.addEventListener('change',function(){dwbUI.pick[g.id]=o.id;dwbUI.confirmReset=false;Array.prototype.forEach.call(card.querySelectorAll('.opt'),function(l){l.className='opt'+(l.getAttribute('for')===id?' on':'');});dwbPreview(prevEl);runBtn.disabled=dwbUI.busy||!dwbTargets().length;});
 if(primary.indexOf(o.id)>=0)card.appendChild(lab);else{extra.appendChild(lab);extraCount++;if(dwbUI.pick[g.id]===o.id)extra.open=true;}
 });if(extraCount)card.appendChild(extra);
 if(g.id==='publication'&&((S&&S.drafts)||[]).length){var sel=h('select',{id:'dwb-src','aria-label':'점검·수정할 기존 글'},[h('option',{value:''},'선택 안 함(만든 홍보글 사용)')].concat(S.drafts.map(function(d){return h('option',{value:d.id},d.title||d.id);})));sel.value=dwbUI.sourceDraftId||'';sel.addEventListener('change',function(){dwbUI.sourceDraftId=sel.value;dwbPreview(prevEl);runBtn.disabled=dwbUI.busy||!dwbTargets().length;});card.appendChild(h('label',{class:'f'},['대상 글',sel]));card.appendChild(h('p',{class:'small'},'기존 글 또는 사전 작성 수정안의 점검입니다. 원문은 보존하고 실제 SNS에는 게시하지 않습니다.'));}
 wrap.appendChild(card);return wrap;
}

function dwbFactsCard(prevEl, runBtn) {
  var card = h("div", { class: "card" }, [h("h2", null, "가게 사실 입력 (5가지)"), h("p", { class: "small" }, "초안은 여기에 적은 사실만 씁니다. 비워 두면 지어내지 않고 '막힘'으로 표시합니다. 기본값은 비어 있습니다.")]);
  var grid = h("div", { class: "fgrid" });
  dwbE().FACT_KEYS.forEach(function (k) {
    var inp = h("input", { type: "text", id: "dwb-f-" + k, maxlength: "80", autocomplete: "off" }); inp.value = dwbUI.facts[k] || "";
    inp.addEventListener("input", function () { dwbUI.facts[k] = inp.value; dwbPreview(prevEl); runBtn.disabled = dwbUI.busy || !dwbTargets().length; });
    grid.appendChild(h("label", { class: "f", for: "dwb-f-" + k }, [dwbE().FACT_LABELS[k], inp]));
  });
  card.appendChild(grid);
  function fill(v) { dwbE().FACT_KEYS.forEach(function (k) { dwbUI.facts[k] = v ? v[k] : ""; var i = grid.querySelector("#dwb-f-" + k); if (i) i.value = dwbUI.facts[k]; }); dwbPreview(prevEl); runBtn.disabled = dwbUI.busy || !dwbTargets().length; }
  card.appendChild(h("div", { class: "row" }, [h("button", { class: "btn alt", type: "button", on: { click: function () { fill(dwbE().DEMO_FACTS); } } }, "가상 예시 채우기"), h("button", { class: "btn alt", type: "button", on: { click: function () { fill(null); } } }, "입력 비우기"), h("span", { class: "small" }, "예시는 가상의 카페이며 실제 가게가 아닙니다.")]));
  return card;
}
function dwbResultCard(r) {
  var c = h("div", { class: "card", "data-dwb-result":"true",role: "region", "aria-label": "결과: " + r.title }, [h("h2", null, r.title), h("div", { class: "row" }, [dwbPill(r.status), r.sourceDraftId ? h("span", { class: "small" }, "대상 글 " + r.sourceDraftId) : null, h("span", { class: "small" }, r.scope || "")])]);
  c.appendChild(h("p", null, r.explanation || ""));
  if (r.revisionLabel) c.appendChild(h("p", { class: "small" }, "표시: " + r.revisionLabel));
  c.appendChild(h("pre", { class: "out" }, r.body || ""));
  var text = r.draft || r.body || "", note = h("span", { class: "small", "aria-live": "polite" });
  c.appendChild(h("div", { class: "row" }, [h("button", { class: "btn", type: "button", on: { click: function () {
    if (typeof copyText === "function") copyText(text, note);
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { note.textContent = "복사됨"; }, function () { note.textContent = "복사 실패: 직접 선택해 복사하세요."; });
    else note.textContent = "이 브라우저는 자동 복사를 지원하지 않습니다."; } } }, r.draft ? "초안 복사" : "내용 복사"), note]));
  if (r.checks) { var ul = h("div"); r.checks.forEach(function (k) { ul.appendChild(h("div", { class: "ck" }, ["□ " + k.label + " — ", h("b", null, DWB_CK[k.state] || k.state)])); }); c.appendChild(ul); }
  if (r.nextTasks && r.nextTasks.length) {
    c.appendChild(h("h3", null, "다음 작업 (실행 전 · 담당 역할)"));
    r.nextTasks.forEach(function (t) { c.appendChild(h("div", { class: "tl" }, [h("b", null, t.title + " "), pill(t.status), h("div", { class: "small" }, "담당 역할: " + t.ownerRole + " · 아직 에이전트가 수행하지 않음")])); });
  }
  if (r.changed) {
    var ch = r.changed, n = function (k, f) { return (ch[k] && ch[k][f] || []).length; };
    c.appendChild(h("p", { class: "small" }, "실제 변경: 작업 +" + n("tasks", "added") + "/-" + n("tasks", "removed") + "/수정 " + n("tasks", "updated") + " · 지식그래프 노드 +" + n("kgNodes", "added") + "/-" + n("kgNodes", "removed") + " · 컨텍스트그래프 노드 +" + n("cgNodes", "added") + "/-" + n("cgNodes", "removed") + " · 근거 +" + n("evidence", "added") + "/수정 " + n("evidence", "updated")));
  }
  c.appendChild(h("div", { class: "row" }, [h("button", { class: "btn alt", type: "button", on: { click: function () { dwbGo("kg"); } } }, "지식그래프에서 보기"), h("button", { class: "btn alt", type: "button", on: { click: function () { dwbGo("cg"); } } }, "컨텍스트그래프에서 보기")]));
  return c;
}
function dwbHistory() {
  var w = dwbWb(), card = h("div", { class: "card" }, [h("h2", null, "선택 이력 (이전 → 이후)")]);
  var hist = (w && w.history) || [];
  if (!hist.length) { card.appendChild(h("p", { class: "small" }, "아직 이력이 없습니다.")); return card; }
  hist.slice().reverse().forEach(function (x) {
    var lines = dwbE().GROUP_ORDER.filter(function (g) { return (x.before || {})[g] !== (x.after || {})[g]; }).map(function (g) { var go = function (o) { var p = o ? dwbOpt(g, o) : null; return p ? p.label : "없음"; }; return go((x.before || {})[g]) + " → " + go((x.after || {})[g]); });
    card.appendChild(h("div", { class: "tl" }, [h("b", null, ({ run: "실행", undo: "되돌림" })[x.kind] || x.kind), " ", h("span", { class: "small" }, (x.at ? dt(x.at) : "") + (x.undone ? " · 되돌려짐" : "") + (x.sourceDraftId ? " · 글 " + x.sourceDraftId : "")), h("div", { class: "small" }, lines.join(" / ") || "변화 없음")]));
  });
  return card;
}
function dwbOwners() {
  var tasks = ((S && S.tasks) || []).filter(function (t) { return t.dwbOwned === true; });
  var card = h("div", { class: "card" }, [h("h2", null, "워크벤치가 만든 작업과 담당")]);
  if (!tasks.length) { card.appendChild(h("p", { class: "small" }, "아직 만든 작업이 없습니다.")); return card; }
  tasks.forEach(function (t) { card.appendChild(h("div", { class: "tl" }, [h("b", null, t.title + " "), pill(t.status), h("div", { class: "small" }, "담당 역할: " + (t.ownerRole || "미지정") + " · " + (t.note || ""))])); });
  return card;
}

function vDecisionWorkbench() {
  var root = h("div", { class: "dwb", "data-v": "decide" });
  root.appendChild(h("h1", null, "결정 워크벤치"));
  root.appendChild(h("p", { class: "sub" }, "선택을 실행하면 작업·지식그래프·컨텍스트그래프가 실제로 바뀝니다. 규칙 기반 생성이며 AI 실행이나 실제 사실 검증이 아닙니다."));
  if (!window.OfficeDecisions) { root.appendChild(h("div", { class: "card err" }, "결정 엔진을 불러오지 못했습니다.")); return root; }
  if (!S) { root.appendChild(h("div", { class: "card" }, "상태를 불러오는 중입니다.")); return root; }
  root.appendChild(h("div", { class: "card", style: "background:var(--amber2)" }, pub()
    ? [h("b", null, "내 브라우저 체험 · 운영 원본 미변경. "), "결과는 이 브라우저(localStorage)에만 workbench로 저장되고 서버·SNS·게시물·승인은 바뀌지 않습니다. 여기서 누른 '실행'은 체험일 뿐 실제 대표 승인이 아닙니다."]
    : [h("b", null, "로컬 파일럿. "), "실행하면 서버 state에 저장됩니다(작업·그래프·근거에 wb- 접두사로 추가). SNS 승인·게시물·가격·지출은 바꾸지 않으며 에이전트가 실제로 일한 것으로 표시하지 않습니다."]));
  root.appendChild(dwbReport());
  var prev = h("div", { "aria-live": "polite" }), runBtn = h("button", { class: "btn", type: "button" }, "선택 실행·결과 만들기");
  root.appendChild(dwbSelectors(prev, runBtn));
  if(dwbUI.activeGroup==="deliverable"||dwbTargets().some(function(gid){var o=dwbOpt(gid,dwbUI.pick[gid]);return o&&o.needsFacts;}))root.appendChild(dwbFactsCard(prev, runBtn));
  var w = dwbWb(), canUndo = !!(w && (w.history || []).some(function (x) { return x.kind === "run" && !x.undone; }));
  runBtn.disabled = dwbUI.busy || !dwbTargets().length;
  runBtn.addEventListener("click", dwbRun);
  var undoBtn = h("button", { class: "btn alt", type: "button", on: { click: dwbUndo } }, "직전 선택 되돌리기"); undoBtn.disabled = dwbUI.busy || !canUndo;
  var rstBtn = h("button", { class: "btn alt", type: "button", on: { click: dwbReset } }, dwbUI.confirmReset ? "정말 초기화 (한 번 더 누르세요)" : "워크벤치 초기화"); rstBtn.disabled = dwbUI.busy || !(w && (w.revision > 0));
  var pc = h("div", { class: "card" }, [h("h2", null, "실행 전 예상 효과"), prev, h("div", { class: "row" }, [runBtn, undoBtn, rstBtn]),
    h("p", { class: "small" }, "초기화는 워크벤치가 만든 작업·근거·그래프 노드만 지우며 기존 자료는 그대로입니다.")]);
  dwbPreview(prev);
  root.appendChild(pc);
  if (dwbUI.msg) root.appendChild(h("div", { class: dwbUI.msgErr ? "err" : "ok", role: "status", "aria-live": "polite", style: "margin:8px 0" }, dwbUI.msg));
  if (dwbUI.warn) root.appendChild(h("div", { class: "warnbox", role: "alert" }, dwbUI.warn));
  var shown = dwbUI.results.slice();
  if (!shown.length && w && w.latest && w.selections && w.selections[w.latest.groupId]) { shown = [w.selections[w.latest.groupId].result]; root.appendChild(h("p", { class: "small" }, "최근 결과 (저장된 선택):")); }
  shown.forEach(function (r) { root.appendChild(dwbResultCard(r)); });
  root.appendChild(dwbOwners());
  root.appendChild(dwbHistory());
  return root;
}

/* ---- 그래프 연동 ---- */
function workbenchGraph(g, kind) {
  var w = dwbWb();
  if (!g || !g.nodes || !dwbUI.focus[kind] || !w || !w.latest) return g;
  var gid = w.latest.groupId, ids = {};
  g.nodes.forEach(function (n) { if (n.dwbGroup === gid) ids[n.id] = 1; });
  if (!Object.keys(ids).length) return g;
  var keep = Object.assign({}, ids);
  g.edges.forEach(function (e) { if (ids[e.from] && !ids[e.to]) keep[e.to] = 1; if (ids[e.to] && !ids[e.from]) keep[e.from] = 1; });
  var out = Object.assign({}, g);
  out.nodes = g.nodes.filter(function (n) { return keep[n.id]; });
  out.edges = g.edges.filter(function (e) { return keep[e.from] && keep[e.to]; });
  return out;
}
function workbenchGraphControls(kind) {
  var w = dwbWb(), box = h("div", { class: "card dwbctl" });
  if (!w || !w.latest) {
    box.appendChild(h("div", { class: "row" }, [h("span", { class: "small" }, "결정 워크벤치에서 선택을 실행하면 이 그래프에 노드가 추가됩니다."), h("button", { class: "btn alt", type: "button", on: { click: function () { tab = "decide"; dwbRefresh(); } } }, "결정 워크벤치 열기")]));
    return box;
  }
  var s = w.selections[w.latest.groupId], o = dwbOpt(w.latest.groupId, w.latest.optionId), r = s && s.result;
  box.appendChild(h("div", null, [h("b", null, "최근 선택: "), (o ? o.label : "") + " → ", r ? [r.title + " ", dwbPill(r.status)] : ""]));
  function tg(on, label) { var b = h("button", { class: "btn" + (dwbUI.focus[kind] === on ? "" : " alt"), type: "button", "aria-pressed": dwbUI.focus[kind] === on ? "true" : "false", on: { click: function () { dwbUI.focus[kind] = on; dwbRefresh(); } } }, label); return b; }
  box.appendChild(h("div", { class: "row" }, [tg(false, "전체 보기"), tg(true, "최근 선택만 보기"), h("button", { class: "btn alt", type: "button", on: { click: function () { tab = "decide"; dwbRefresh(); } } }, "결정 워크벤치")]));
  return box;
}
var DWB_NODEMAP = { blocked: ["route", "course-prep"], unknown: ["deliverable", "research"], hypothesis: ["route", "free-demand"], content: ["deliverable", "promo"], offer: ["deliverable", "promo"], exercise: ["deliverable", "lesson"], evidence: ["deliverable", "research"], observed: ["deliverable", "research"], gate: ["publication", "review"], human: ["publication", "review"], decision: ["route", "free-demand"], critique: ["publication", "review"] };
function workbenchNodeActions(kind, node) {
  var box = h("div", { class: "row" });
  if (!node) return box;
  var gid, oid;
  if (node.dwbGroup) { gid = node.dwbGroup; oid = node.dwbOption; }
  else { var m = DWB_NODEMAP[node.type]; if (m) { gid = m[0]; oid = m[1]; } }
  if (!gid) return box;
  var o = dwbOpt(gid, oid); if (!o) return box;
  box.appendChild(h("button", { class: "btn", type: "button", on: { click: function () { openDecisionWorkbench(gid, oid); } } }, node.dwbGroup ? "이 선택 다시 열기: " + o.label : "워크벤치에서 '" + o.label + "' 선택"));
  if (!node.dwbGroup && (gid === "route" || gid === "publication")) {
    var alt = gid === "route" ? ["route", "hold"] : ["publication", "hold"], ao = dwbOpt(alt[0], alt[1]);
    box.appendChild(h("button", { class: "btn alt", type: "button", on: { click: function () { openDecisionWorkbench(alt[0], alt[1]); } } }, "'" + ao.label + "' 선택"));
  }
  return box;
}
