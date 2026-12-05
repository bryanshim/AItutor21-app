/* ===== office-v2.js =====================================================
 * Redesigned office tab + shell helpers. Reference implementation.
 * Integration: paste/inline LAST inside the existing IIFE, right before the
 * final `load();` call. Uses (does not redefine) h, sv, pill, dt, evById,
 * snapById, STATUS_KO, S, tab, selAgent, decoOn, officeSvg, sprites, raf, ROOMS.
 * Overrides by later function declaration (hoisting): vOffice, updateOffice,
 * buildSprite, startLoop. Keeps ids meetCard / agentDetail / agentList.
 * All original art is drawn here as generic SVG pixel art. No external asset.
 * Does not touch the engine, API, approval logic or stored state.
 * ======================================================================= */

var V2_SK = ["#f2c9a0", "#e0a878", "#f6d7b8", "#c68a5c", "#8d5a3b", "#fbdcc0"];
var V2_HR = ["#2b1d12", "#5a3a1e", "#1c1c1c", "#9aa0a6", "#b45309", "#7c2d12", "#d9b36c", "#33406b"];
var V2_SH = ["#ef6c57", "#4f9d7a", "#e9b949", "#7a6bd1", "#d9dde3", "#e07aa8", "#4aa3df", "#8a6d4f", "#2f3e5e", "#c8553d"];
var V2_ST_COLOR = { running: "#14b8a6", completed: "#22c55e", blocked: "#ef4444", idle: "#94a3b8", pending: "#f59e0b" };
var V2_ST_LABEL = { running: "실행 중", completed: "완료", blocked: "막힘", idle: "대기", pending: "대기열" };
var V2_NAVICONS = {
  office: "M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4",
  writing: "M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z",
  decide: "M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9",
  analysis: "M4 20V10M10 20V4M16 20v-8M22 20H2",
  perf: "M3 17l6-6 4 4 8-8M15 7h6v6",
  att: "M21 11l-8.5 8.5a5 5 0 01-7-7L14 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L15 7",
  meet: "M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M10 11a4 4 0 100-8 4 4 0 000 8M21 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8",
  management: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  ref: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M8 7h7",
  flow: "M6 3v12M18 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM18 9a9 9 0 01-9 9",
  kg: "M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  cg: "M12 2l10 5-10 5L2 7zM2 17l10 5 10-5M2 12l10 5 10-5",
  strategy: "M5 21V4M5 4h11l-2 4 2 4H5",
  posts: "M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9zM14 3v6h6M8 13h8M8 17h6",
  conn: "M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1",
  jevsec: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  jevcase: "M4 4h16v13H4zM8 21h8M12 17v4M8 9l3 3 5-5",
  jevonto: "M6 6a2 2 0 100 .01M18 6a2 2 0 100 .01M12 18a2 2 0 100 .01M7.500 7.500l3.500 9M16.500 7.500l-3.500 9M8 6h8",
  jevpack: "M4 5h16v14H4zM4 9h16M8 13h5M8 16h8",
  jevtodo: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  arch: "M3 5h7v5H3zM14 5h7v5h-7zM8.500 14h7v5h-7zM6.500 10v2h11v-2M12 12v2",
  lkd: "M4 20V4M4 20h16M8 16l3-4 3 2 5-7",
  jevhub: "M13 2L4 14h7l-1 8 9-12h-7z",
  sns: "M4 5h16v11H8l-4 4zM8 9h8M8 12h5",
  jevbiz: "M3 8h18v11H3zM9 8V5h6v3M3 13h18",
  jevai: "M7 7h10v10H7zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4",
  mine: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  follow: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a7 7 0 0114 0v1M19 8v6M16 11h6",
  sales: "M3 5h2l2.4 10.5h10.2L20 8H7M9 20a1 1 0 100-2 1 1 0 000 2zM17 20a1 1 0 100-2 1 1 0 000 2z",
  global: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9s1.300-6.400 3.800-9z",
  quality: "M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17l-6.1 3.6 1.4-6.8L2.2 9.1l6.9-.8z"
};
var V2_GROUPS = [
  ["핵심 5단계", ["global", "mine", "follow", "writing", "sales"]],
  ["JEV 공모전 준비", ["jevhub", "jevsec", "jevcase", "jevonto", "jevpack", "jevbiz", "jevai"]],
  ["오피스", ["office", "meet", "strategy"]],
  ["업무", ["decide", "analysis"]],
  ["성과", ["sns", "perf", "att", "posts", "lkd"]],
  ["자료", ["ref", "management", "flow", "kg", "cg", "conn"]],
  ["점검", ["quality", "jevtodo", "arch"]]
];

/* ---------- tiny svg string helpers ---------- */
function v2r(x, y, w, hh, f, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="' + f + '"' + (o != null ? ' opacity="' + o + '"' : "") + "/>"; }
function v2books(x, y, w, hmax, seed) {
  var cols = ["#c0392b", "#2e86c1", "#f1c40f", "#27ae60", "#8e44ad", "#e67e22", "#ecf0f1", "#16a085"], s = "", cx = x, i = 0;
  while (cx < x + w - 1) {
    var bw = 2 + ((i * 7 + seed) % 2), bh = hmax - ((i * 5 + seed) % 4);
    if (cx + bw > x + w) bw = x + w - cx;
    s += v2r(cx, y + hmax - bh, bw, bh, cols[(i + seed) % 8]) + v2r(cx, y + hmax - bh, bw, 1, "#fff", 0.25);
    cx += bw; i++;
  }
  return s;
}
function v2pat(id, w, hh, inner) { return '<pattern id="' + id + '" width="' + w + '" height="' + hh + '" patternUnits="userSpaceOnUse">' + inner + "</pattern>"; }
function v2sym(id, inner) { return '<g id="v2-' + id + '">' + inner + "</g>"; }

function v2defs() {
  var d = "";
  d += v2pat("v2-carpet", 8, 8, v2r(0, 0, 8, 8, "#5b8db8") + v2r(1, 1, 1, 1, "#6c9fca") + v2r(5, 5, 1, 1, "#6c9fca") + v2r(5, 1, 1, 1, "#4d7da6") + v2r(1, 5, 1, 1, "#4d7da6"));
  d += v2pat("v2-carpet2", 8, 8, v2r(0, 0, 8, 8, "#7fae9a") + v2r(1, 1, 1, 1, "#90bfab") + v2r(5, 5, 1, 1, "#90bfab") + v2r(5, 1, 1, 1, "#6e9d89") + v2r(1, 5, 1, 1, "#6e9d89"));
  d += v2pat("v2-wood", 16, 16, v2r(0, 0, 16, 16, "#c9a06a") + v2r(0, 7, 16, 1, "#a97b45") + v2r(0, 15, 16, 1, "#a97b45") + v2r(0, 0, 1, 7, "#b88c56") + v2r(8, 8, 1, 7, "#b88c56") + v2r(3, 2, 5, 1, "#d7b27c") + v2r(11, 10, 4, 1, "#d7b27c"));
  d += v2pat("v2-wood2", 16, 16, v2r(0, 0, 16, 16, "#b98a58") + v2r(0, 7, 16, 1, "#9a6e3f") + v2r(0, 15, 16, 1, "#9a6e3f") + v2r(0, 0, 1, 7, "#a87a48") + v2r(8, 8, 1, 7, "#a87a48") + v2r(3, 2, 5, 1, "#c89b68") + v2r(11, 10, 4, 1, "#c89b68"));
  d += v2pat("v2-slate", 16, 16, v2r(0, 0, 16, 16, "#b3c0d0") + v2r(15, 0, 1, 16, "#9aa9bb") + v2r(0, 15, 16, 1, "#9aa9bb") + v2r(0, 0, 8, 8, "#bac6d5") + v2r(8, 8, 8, 8, "#bac6d5"));
  d += v2pat("v2-parquet", 16, 16, v2r(0, 0, 16, 16, "#d4a76e") + v2r(0, 2, 8, 1, "#b9894f") + v2r(0, 5, 8, 1, "#b9894f") + v2r(10, 0, 1, 8, "#b9894f") + v2r(13, 0, 1, 8, "#b9894f") + v2r(2, 8, 1, 8, "#b9894f") + v2r(5, 8, 1, 8, "#b9894f") + v2r(8, 10, 8, 1, "#b9894f") + v2r(8, 13, 8, 1, "#b9894f") + v2r(0, 8, 16, 1, "#a97b45") + v2r(8, 0, 1, 16, "#a97b45"));
  d += v2pat("v2-tile", 16, 16, v2r(0, 0, 16, 16, "#e8ecf1") + v2r(15, 0, 1, 16, "#cfd6e0") + v2r(0, 15, 16, 1, "#cfd6e0") + v2r(0, 0, 8, 8, "#eef1f5") + v2r(8, 8, 8, 8, "#eef1f5"));
  d += v2pat("v2-corr", 16, 16, v2r(0, 0, 16, 16, "#cfd8e4") + v2r(15, 0, 1, 16, "#bcc7d6") + v2r(0, 15, 16, 1, "#bcc7d6"));
  d += v2sym("plant", v2r(1, 19, 10, 1, "#000", 0.15) + v2r(4, 0, 2, 3, "#2f8a4a") + v2r(2, 2, 3, 4, "#3aa25a") + v2r(6, 1, 4, 5, "#3aa25a") + v2r(0, 5, 4, 4, "#2f8a4a") + v2r(8, 5, 4, 4, "#2f8a4a") + v2r(3, 6, 6, 4, "#58c27a") + v2r(5, 3, 2, 3, "#7fdc9c") + v2r(3, 10, 6, 2, "#5b3a22") + v2r(2, 12, 8, 1, "#fff") + v2r(3, 13, 6, 6, "#ece6da") + v2r(3, 17, 6, 2, "#cfc7b6"));
  d += v2sym("wshelf", v2r(0, 0, 28, 18, "#7a4b25") + v2r(2, 2, 24, 7, "#4a2c14") + v2r(2, 10, 24, 6, "#4a2c14") + v2books(3, 3, 22, 6, 1) + v2books(3, 11, 22, 5, 3) + v2r(0, 17, 28, 1, "#4a2c14"));
  d += v2sym("shelf", v2r(1, 22, 30, 2, "#000", 0.14) + v2r(0, 0, 32, 22, "#8a5a2b") + v2r(2, 2, 28, 8, "#4a2c14") + v2r(2, 12, 28, 8, "#4a2c14") + v2books(3, 3, 26, 7, 2) + v2books(3, 13, 26, 7, 5) + v2r(0, 0, 32, 1, "#b07a42") + v2r(0, 10, 32, 2, "#6b4220"));
  d += v2sym("win", v2r(0, 0, 26, 16, "#e8eef7") + v2r(2, 2, 10, 12, "#8ecdf5") + v2r(14, 2, 10, 12, "#8ecdf5") + v2r(3, 3, 3, 1, "#fff") + v2r(15, 3, 3, 1, "#fff") + v2r(5, 7, 4, 2, "#fff", 0.9) + v2r(17, 9, 4, 2, "#fff", 0.9) + v2r(-1, 15, 28, 2, "#c7d2e0"));
  d += v2sym("frame", v2r(0, 0, 18, 13, "#7a4b25") + v2r(2, 2, 14, 9, "#a8d8f0") + v2r(2, 8, 14, 3, "#5aa469") + v2r(5, 6, 5, 2, "#7bbf7f") + v2r(12, 3, 2, 2, "#fde047"));
  d += v2sym("clock", v2r(1, 0, 8, 10, "#334155") + v2r(0, 1, 10, 8, "#334155") + v2r(1, 1, 8, 8, "#f8fafc") + v2r(5, 2, 1, 4, "#334155") + v2r(5, 5, 3, 1, "#334155"));
  d += v2sym("sofa", v2r(2, 16, 34, 2, "#000", 0.14) + v2r(0, 0, 36, 7, "#6b4b8a") + v2r(2, 7, 32, 8, "#8a63b0") + v2r(0, 5, 5, 11, "#5a3c78") + v2r(31, 5, 5, 11, "#5a3c78") + v2r(17, 7, 1, 8, "#6b4b8a") + v2r(5, 7, 26, 1, "#a883cc"));
  d += v2sym("table", v2r(1, 12, 20, 2, "#000", 0.14) + v2r(0, 0, 20, 9, "#b98a58") + v2r(0, 9, 20, 3, "#8a5a2b") + v2r(1, 1, 18, 1, "#d6a874") + v2r(3, 3, 5, 3, "#fff") + v2r(12, 3, 4, 3, "#e74c3c"));
  d += v2sym("cooler", v2r(0, 20, 10, 1, "#000", 0.15) + v2r(1, 8, 8, 12, "#e5e7eb") + v2r(1, 8, 8, 2, "#cbd5e1") + v2r(2, 0, 6, 9, "#8fd3f4") + v2r(2, 0, 6, 2, "#bfe8fb") + v2r(4, 12, 2, 2, "#2563eb"));
  d += v2sym("printer", v2r(0, 14, 20, 1, "#000", 0.15) + v2r(0, 5, 20, 9, "#d1d5db") + v2r(2, 1, 16, 5, "#f8fafc") + v2r(3, 9, 14, 2, "#64748b") + v2r(15, 7, 2, 1, "#22c55e"));
  d += v2sym("easel", v2r(0, 0, 34, 20, "#94a3b8") + v2r(1, 1, 32, 18, "#f8fafc") + v2r(4, 4, 14, 1, "#64748b") + v2r(4, 8, 22, 1, "#94a3b8") + v2r(4, 12, 10, 1, "#64748b") + v2r(24, 4, 5, 5, "#fde047") + v2r(24, 11, 5, 5, "#fb7185") + v2r(6, 20, 2, 7, "#64748b") + v2r(26, 20, 2, 7, "#64748b"));
  d += v2sym("bin", v2r(0, 0, 8, 9, "#64748b") + v2r(0, 0, 8, 2, "#94a3b8") + v2r(2, 3, 1, 5, "#475569"));
  d += v2sym("stool", v2r(1, 0, 8, 2, "#a88ac4") + v2r(0, 2, 10, 6, "#8e6bb0") + v2r(2, 8, 6, 2, "#4a3563"));
  d += v2sym("screen", v2r(0, 0, 64, 16, "#1f2937") + v2r(2, 2, 60, 12, "#dbeafe") + v2r(6, 10, 6, 2, "#60a5fa") + v2r(14, 7, 6, 5, "#60a5fa") + v2r(22, 4, 6, 8, "#93c5fd") + v2r(34, 5, 22, 1, "#94a3b8") + v2r(34, 8, 16, 1, "#94a3b8") + v2r(34, 11, 20, 1, "#94a3b8"));
  return "<defs>" + d + "</defs>";
}

/* ---------- rooms ---------- */
var V2_RW = 224, V2_RH = 168;
var V2_ROOMS = [
  { team: "조사", c: "#3b6ea5", x: 10, y: 10, floor: "v2-carpet", wall: "#9fb4cf",
    wallItems: [["win", 70, 7], ["wshelf", 104, 7], ["frame", 142, 8], ["clock", 178, 9], ["win", 192, 7]],
    rug: [54, 112, 118, 44, "#2f5f8a", "#3d74a3"], lounge: [["shelf", 12, 134], ["table", 102, 128], ["plant", 182, 140], ["cooler", 200, 138]] },
  { team: "제작", c: "#c2410c", x: 245, y: 10, floor: "v2-wood", wall: "#d8b99a",
    wallItems: [["frame", 68, 8], ["win", 94, 7], ["win", 128, 7], ["wshelf", 164, 7]],
    rug: [64, 112, 94, 44, "#a8473a", "#c05a4a"], lounge: [["sofa", 92, 116], ["table", 102, 138], ["plant", 14, 140], ["printer", 176, 142], ["plant", 204, 140]] },
  { team: "견제", c: "#9f1239", x: 480, y: 10, floor: "v2-slate", wall: "#a9b5c7",
    wallItems: [["win", 68, 7], ["win", 100, 7], ["clock", 136, 9], ["wshelf", 158, 7]],
    lounge: [["bin", 18, 146], ["plant", 36, 140], ["stool", 84, 134], ["table", 98, 130], ["stool", 124, 134], ["plant", 190, 140]] },
  { team: "실습", c: "#15803d", x: 10, y: 192, floor: "v2-parquet", wall: "#c9c2a0",
    wallItems: [["wshelf", 66, 7], ["frame", 102, 8], ["win", 130, 7], ["win", 162, 7]],
    lounge: [["shelf", 12, 134], ["table", 92, 134], ["stool", 78, 136], ["easel", 150, 118], ["plant", 198, 140]] },
  { team: "교육", c: "#7c3aed", x: 245, y: 192, floor: "v2-carpet2", wall: "#b6c5bb",
    wallItems: [["win", 68, 7], ["frame", 106, 8], ["wshelf", 134, 7], ["clock", 176, 9]],
    rug: [40, 110, 144, 46, "#3f7d6a", "#4e917c"], lounge: [["sofa", 56, 114], ["sofa", 132, 114], ["table", 102, 134], ["plant", 12, 140], ["plant", 202, 140]] },
  { team: "운영", c: "#0f766e", x: 480, y: 192, floor: "v2-tile", wall: "#b5c3d6",
    wallItems: [["frame", 68, 8], ["win", 92, 7], ["win", 124, 7], ["clock", 160, 9], ["wshelf", 178, 7]],
    lounge: [["printer", 18, 142], ["cooler", 56, 138], ["table", 100, 132], ["plant", 176, 140], ["bin", 204, 148]] }
];
var V2_STX = [41, 112, 183];

function v2use(sym, x, y) { return '<use href="#v2-' + sym + '" x="' + x + '" y="' + y + '"/>'; }
function v2roomArt(r) {
  var W = V2_RW, H = V2_RH, s = '<g transform="translate(' + r.x + "," + r.y + ')">';
  s += v2r(0, 0, W, H, "url(#" + r.floor + ")");
  if (r.rug) { var g = r.rug; s += v2r(g[0], g[1], g[2], g[3], g[4]) + v2r(g[0] + 2, g[1] + 2, g[2] - 4, g[3] - 4, g[5]) + v2r(g[0] + 5, g[1] + 5, g[2] - 10, 1, g[4], 0.6) + v2r(g[0] + 5, g[1] + g[3] - 6, g[2] - 10, 1, g[4], 0.6); }
  s += v2r(0, 26, W, 3, "#000", 0.14);
  s += v2r(0, 0, W, 6, "#26344a") + v2r(0, 6, W, 20, r.wall) + v2r(0, 6, W, 1, "#fff", 0.3) + v2r(0, 18, W, 6, "#000", 0.08) + v2r(0, 24, W, 2, "#3b4d6b");
  s += v2r(0, 0, 4, H, "#26344a") + v2r(W - 4, 0, 4, H, "#26344a") + v2r(4, 26, 1, H - 30, "#fff", 0.12);
  s += v2r(0, H - 4, 100, 4, "#26344a") + v2r(124, H - 4, 100, 4, "#26344a") + v2r(100, H - 4, 24, 4, "#8a6a45") + v2r(102, H - 12, 20, 8, "#7c5a3a") + v2r(104, H - 10, 16, 4, "#9b7650");
  var sw = r.team.length * 10 + 16;
  s += v2r(8, 7, sw, 13, r.c) + v2r(8, 7, sw, 1, "#fff", 0.3) + v2r(8, 19, sw, 1, "#000", 0.25) +
    '<text x="' + (8 + sw / 2) + '" y="17" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff" class="v2-t">' + r.team + "팀</text>";
  r.wallItems.forEach(function (it) { s += v2use(it[0], it[1], it[2]); });
  r.lounge.forEach(function (it) { s += v2use(it[0], it[1], it[2]); });
  return s + "</g>";
}
function v2meetArt() {
  var X = 10, Y = 374, W = 700, H = 138, s = '<g transform="translate(' + X + "," + Y + ')">';
  s += v2r(0, 0, W, H, "url(#v2-wood2)");
  s += v2r(0, 26, W, 3, "#000", 0.14) + v2r(0, 0, W, 6, "#26344a") + v2r(0, 6, W, 20, "#c9b79a") + v2r(0, 6, W, 1, "#fff", 0.3) + v2r(0, 18, W, 6, "#000", 0.08) + v2r(0, 24, W, 2, "#3b4d6b");
  s += v2r(0, 0, 4, H, "#26344a") + v2r(W - 4, 0, 4, H, "#26344a") + v2r(0, H - 4, W, 4, "#26344a");
  s += v2use("win", 20, 7) + v2use("win", 52, 7) + v2use("frame", 150, 8) + v2use("screen", 190, 6) + v2use("wshelf", 464, 7) + v2use("clock", 504, 9) + v2use("win", 640, 7) + v2use("win", 608, 7);
  var sw = 120;
  s += v2r(350 - sw / 2 - 40, 7, sw, 13, "#b45309") + v2r(350 - sw / 2 - 40, 7, sw, 1, "#fff", 0.3) + v2r(350 - sw / 2 - 40, 19, sw, 1, "#000", 0.25) +
    '<text x="' + (350 - 40) + '" y="17" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff" class="v2-t">사람 승인 구역</text>';
  s += v2r(228, 44, 244, 80, "#334e7a") + v2r(230, 46, 240, 76, "#3f5f93") + v2r(234, 50, 232, 1, "#334e7a", 0.7) + v2r(234, 118, 232, 1, "#334e7a", 0.7);
  s += v2use("plant", 8, 112) + v2use("plant", 676, 112) + v2use("sofa", 124, 108) + v2use("table", 530, 112) + v2use("cooler", 500, 104) + v2use("bin", 580, 118);
  return s + "</g>";
}
/* table, chairs and the two human approvers: one clickable group, added by vOffice */
function v2tableArt() {
  var s = "";
  [300, 350, 400].forEach(function (cx, i) {
    s += v2r(cx - 9, 438, 18, 14, "#6b7280") + v2r(cx - 9, 438, 18, 2, "#fff", 0.25);
  });
  [300, 400].forEach(function (cx, i) {
    var sk = V2_SK[i * 3 + 1], hr = V2_HR[i * 2 + 1];
    s += v2r(cx - 8, 452, 16, 12, "#2f3e5e") + v2r(cx - 9, 453, 2, 9, "#2f3e5e") + v2r(cx + 7, 453, 2, 9, "#2f3e5e") + v2r(cx - 2, 452, 4, 7, "#f8fafc") + v2r(cx - 1, 453, 2, 6, "#b91c1c");
    s += v2r(cx - 5, 441, 10, 4, hr) + v2r(cx - 5, 445, 10, 7, sk) + v2r(cx - 3, 448, 2, 1, "#1f2937") + v2r(cx + 1, 448, 2, 1, "#1f2937") + v2r(cx - 1, 451, 2, 1, "#b45f4a");
  });
  s += v2r(250, 468, 200, 3, "#000", 0.16) + v2r(248, 458, 204, 14, "#b98a58") + v2r(248, 458, 204, 2, "#d6a874") + v2r(248, 470, 204, 5, "#8a5a2b") + v2r(250, 475, 4, 5, "#5c3a1b") + v2r(446, 475, 4, 5, "#5c3a1b");
  s += v2r(282, 461, 16, 9, "#f8fafc") + v2r(284, 463, 12, 1, "#94a3b8") + v2r(284, 466, 8, 1, "#94a3b8") + v2r(330, 461, 18, 10, "#e5e7eb") + v2r(331, 462, 16, 6, "#60a5fa") + v2r(380, 462, 5, 5, "#fff") + v2r(381, 463, 3, 1, "#7c4a21") + v2r(404, 461, 14, 9, "#fef9c3");
  [300, 350, 400].forEach(function (cx) { s += v2r(cx - 9, 482, 18, 12, "#6b7280") + v2r(cx - 9, 482, 18, 2, "#fff", 0.25) + v2r(cx - 9, 492, 18, 2, "#000", 0.2); });
  return s;
}

/* ---------- sprites / stations ---------- */
function v2screen(st) {
  var b = { running: "#0f766e", completed: "#15803d", blocked: "#b91c1c", idle: "#334155", pending: "#b45309" }[st] || "#475569", s = v2r(0, 0, 20, 10, b);
  if (st === "running") s += v2r(2, 2, 8, 1, "#99f6e4") + v2r(2, 4, 12, 1, "#99f6e4") + v2r(2, 6, 6, 1, "#99f6e4") + v2r(11, 6, 5, 1, "#fde68a") + v2r(17, 8, 2, 1, "#fff");
  else if (st === "completed") s += v2r(4, 5, 2, 2, "#dcfce7") + v2r(6, 7, 2, 2, "#dcfce7") + v2r(8, 5, 2, 2, "#dcfce7") + v2r(10, 3, 2, 2, "#dcfce7") + v2r(12, 1, 2, 2, "#dcfce7");
  else if (st === "blocked") s += v2r(9, 1, 2, 5, "#fee2e2") + v2r(9, 7, 2, 2, "#fee2e2");
  else if (st === "pending") s += v2r(4, 4, 2, 2, "#fef3c7") + v2r(9, 4, 2, 2, "#fef3c7") + v2r(14, 4, 2, 2, "#fef3c7");
  else if (st === "idle") s += v2r(2, 3, 10, 1, "#475569") + v2r(2, 5, 6, 1, "#475569") + v2r(2, 7, 2, 1, "#94a3b8");
  else s += v2r(9, 2, 2, 2, "#e2e8f0") + v2r(9, 5, 2, 1, "#e2e8f0") + v2r(9, 7, 2, 2, "#e2e8f0");
  return s + v2r(1, 1, 3, 1, "#fff", 0.3);
}
function v2plateW(name) { var w = 0; String(name).split("").forEach(function (ch) { w += ch === " " ? 3.5 : (/[\u3131-\uD7A3]/.test(ch) ? 9.3 : 5.6); }); return Math.min(68, Math.round(w + 16)); }
function v2personArt(n, c) {
  var sk = V2_SK[n % 6], hr = V2_HR[(n * 5 + 1) % 8], sh = V2_SH[(n * 3 + 2) % 10], st = (n * 3 + 1) % 7, s = "";
  s += v2r(-8, 34, 16, 7, sh) + v2r(-9, 35, 2, 5, sh) + v2r(7, 35, 2, 5, sh) + v2r(-8, 39, 16, 2, "#000", 0.15);
  if (n % 4 === 1) s += v2r(-6, 33, 12, 3, sh) + v2r(-6, 33, 12, 1, "#000", 0.15);
  s += v2r(-2, 32, 4, 3, sk) + v2r(-3, 34, 6, 1, c);
  if (st === 1) s += v2r(-6, 25, 12, 15, hr) + v2r(-6, 25, 12, 1, "#fff", 0.22) + v2r(-1, 28, 2, 10, "#000", 0.12);
  else if (st === 5) s += v2r(-6, 24, 12, 11, hr) + v2r(-4, 26, 2, 2, "#fff", 0.2) + v2r(1, 28, 2, 2, "#fff", 0.2) + v2r(-2, 31, 2, 2, "#fff", 0.2);
  else if (st === 6) s += v2r(-5, 25, 10, 9, sk) + v2r(-6, 28, 1, 4, hr) + v2r(5, 28, 1, 4, hr) + v2r(-5, 32, 10, 2, hr) + v2r(-5, 25, 10, 1, "#fff", 0.2);
  else {
    s += v2r(-5, 25, 10, 9, hr) + v2r(-3, 25, 6, 1, "#fff", 0.25) + v2r(-6, 29, 1, 3, sk) + v2r(5, 29, 1, 3, sk);
    if (st === 2) s += v2r(-2, 21, 4, 4, hr) + v2r(-3, 23, 6, 2, hr);
    if (st === 3) s += v2r(-6, 24, 12, 5, "#f59e0b") + v2r(-6, 24, 12, 1, "#fff", 0.3) + v2r(-5, 29, 10, 1, "#92400e");
    if (st === 4) s += v2r(-6, 24, 12, 2, "#374151") + v2r(-7, 28, 2, 6, "#374151") + v2r(5, 28, 2, 6, "#374151");
  }
  return s;
}
function buildSprite(a, idx, c) {
  var n = parseInt(a.id, 10) || idx, st = String(a.status || "unknown").replace(/[^a-z-]/gi, ""), s = "";
  s += '<ellipse class="ring" cx="0" cy="58" rx="32" ry="4" fill="#60a5fa" opacity="0"/>';
  s += v2r(-27, 33, 54, 3, "#000", 0.15);
  s += v2r(-27, 14, 54, 15, "#c28d57") + v2r(-27, 14, 54, 2, "#e0b27a") + v2r(-27, 27, 54, 5, "#8a5a2b") + v2r(-27, 31, 3, 4, "#5c3a1b") + v2r(24, 31, 3, 4, "#5c3a1b");
  s += v2r(-14, 0, 28, 17, "#1f2937") + v2r(-14, 0, 28, 1, "#4b5563") + v2r(-3, 16, 6, 2, "#374151") + v2r(-6, 17, 12, 1, "#4b5563");
  s += '<g class="scr" transform="translate(-10,2)">' + v2screen(st) + "</g>";
  s += v2r(-8, 21, 16, 4, "#e5e7eb") + v2r(-7, 22, 14, 1, "#9ca3af") + v2r(-7, 24, 14, 1, "#9ca3af") + v2r(13, 22, 3, 4, "#e5e7eb");
  s += v2r(-24, 18, 5, 5, "#fff") + v2r(-23, 19, 3, 1, "#7c4a21") + v2r(-19, 19, 1, 3, "#fff") + v2r(18, 17, 8, 9, "#fef9c3") + v2r(19, 19, 6, 1, "#a3a3a3") + v2r(19, 22, 5, 1, "#a3a3a3");
  if (n % 3 === 0) s += v2r(-26, 15, 4, 3, "#58c27a");
  s += v2r(-10, 38, 20, 11, c) + v2r(-10, 38, 20, 2, "#fff", 0.3) + v2r(-10, 47, 20, 2, "#000", 0.2) + v2r(-2, 49, 4, 2, "#374151") + v2r(-7, 51, 4, 2, "#111827") + v2r(3, 51, 4, 2, "#111827");
  s += '<g class="who">' + v2personArt(n, c) + "</g>";
  var w = v2plateW(a.name);
  s += '<g class="v2-plate"><rect x="' + (-w / 2) + '" y="54" width="' + w + '" height="13" rx="3" fill="#fff" stroke="#cbd5e1"/><circle class="dot" cx="' + (-w / 2 + 6) + '" cy="60.5" r="2.6" fill="' + (V2_ST_COLOR[st] || "#94a3b8") + '"/><text class="v2-t" x="' + (-w / 2 + 11) + '" y="64" font-size="9" font-weight="700" fill="#1e293b">' + String(a.name).replace(/&/g, "&amp;") + "</text></g>";
  s += '<rect class="sel" x="-31" y="-3" width="62" height="71" rx="3" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4 2" opacity="0"/>';
  s += '<rect class="hit" x="-31" y="-3" width="62" height="71" fill="#000" fill-opacity="0"/>';
  var g = sv("g", { class: "spr v2-st " + st, tabindex: "0", role: "button", "data-id": a.id, "data-st": st, style: "cursor:pointer",
    on: { click: function () { v2select(a.id); }, keydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); v2select(a.id); } } } });
  g.innerHTML = s;
  g.setAttribute("aria-label", "#" + a.id + " " + a.name + ", " + a.team + (a.team === "총괄" || a.team === "심사" ? "" : "팀") + ", 저장된 상태 " + (STATUS_KO[a.status] || a.status) + ". 누르면 상세 보기");
  return g;
}
function v2select(id) { selAgent = id; updateOffice(); }

/* ---------- shell helpers (run once at load) ---------- */
function v2navSetup() {
  var nv = document.getElementById("nav");
  if (!nv || nv.getAttribute("data-v2")) return;
  nv.setAttribute("data-v2", "1");
  var btns = {};
  Array.prototype.forEach.call(nv.querySelectorAll("button[data-t]"), function (b) {
    var k = b.getAttribute("data-t"), label = b.textContent;
    b.textContent = "";
    b.setAttribute("title", label);
    var ic = sv("svg", { class: "v2-ic", viewBox: "0 0 24 24", width: 18, height: 18, "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, sv("path", { d: V2_NAVICONS[k] || "M4 12h16" }));
    b.appendChild(ic); b.appendChild(h("span", { class: "v2-lb" }, label));
    btns[k] = b;
  });
  V2_GROUPS.forEach(function (g) {
    nv.appendChild(h("div", { class: "v2-grp", role: "presentation" }, g[0]));
    g[1].forEach(function (k) { if (btns[k]) { nv.appendChild(btns[k]); delete btns[k]; } });
  });
  for (var k in btns) nv.appendChild(btns[k]);
  var brandB = document.querySelector(".brand b");
  if (brandB && !brandB.getAttribute("data-v2")) { brandB.setAttribute("data-v2", "1"); brandB.textContent = ""; brandB.appendChild(h("span", { class: "v2-nb" }, "AItutor21")); brandB.appendChild(h("span", { class: "v2-nb" }, "AI교육 스튜디오")); }
}
function v2topSetup() {
  var mainEl = document.querySelector("main");
  if (!mainEl || document.getElementById("v2-top")) return;
  var title = h("div", { class: "v2-title", id: "v2-title" }, "오피스");
  var date = h("span", { class: "v2-date", id: "v2-date" }, "");
  var chip = h("span", { class: "v2-chip", id: "v2-chip", role: "note" }, [h("i", { "aria-hidden": "true" }), "역할 설계·호출 대기 / 실제 SNS 게시 없음"]);
  var top = h("div", { id: "v2-top", class: "v2-top" }, [title, h("div", { class: "v2-topr" }, [chip, date])]);
  mainEl.insertBefore(top, mainEl.firstChild);
  var bn = document.getElementById("banner");
  if (bn) { bn.setAttribute("tabindex", "0"); bn.setAttribute("title", "누르면 전체 안내를 펼치거나 접습니다"); var tg = function () { bn.classList.toggle("open"); }; bn.addEventListener("click", tg); bn.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tg(); } }); }
  function tick() {
    var sel = document.querySelector('#nav button[aria-selected="true"] .v2-lb');
    if (sel && title.textContent !== sel.textContent) title.textContent = sel.textContent;
    date.textContent = S && S.updatedAt ? "state 갱신 " + dt(S.updatedAt) : "state 불러오는 중";
  }
  tick(); setInterval(tick, 1500);
  var navEl = document.getElementById("nav");
  if (navEl) navEl.addEventListener("click", function () { setTimeout(tick, 0); });
}
v2navSetup(); v2topSetup();

/* ---------- office view ---------- */
function v2go(k) { var b = document.querySelector('#nav button[data-t="' + k + '"]'); if (b) b.click(); }
function v2quick(key) {
  if (key === "writing") { if (typeof writingUI !== "undefined" && writingUI) writingUI.section = "strategies"; v2go("writing"); }
  else if (key === "promo") { if (typeof openDecisionWorkbench === "function") openDecisionWorkbench("deliverable", "promo"); else v2go("decide"); }
  else v2go(key);
}
function v2roleAction(a) {
  var t = a.team, m = { "총괄": ["보고·결정·결과 열기", "decide"], "조사": ["레퍼런스 보기", "ref"], "제작": ["글쓰기 전략 화면 열기", "writing"], "견제": ["임원회의 열기", "meet"], "실습": ["업무플로우 보기", "flow"], "교육": ["분석·제안 기록 보기", "analysis"], "심사": ["임원회의 열기", "meet"], "운영": ["성과 분석 보기", "perf"] };
  if (a.id === "17") return ["게시물 기록 보기", "posts"];
  if (a.id === "19") return ["연결상태 보기", "conn"];
  return m[t] || ["보고·결정·결과 열기", "decide"];
}
function v2taskState(t) { var s = t.status; return s === "completed" || s === "processed" ? "done" : s === "blocked" ? "blocked" : s === "running" ? "running" : "pending"; }
function v2counts() {
  var ag = (S && S.agents) || [], ts = (S && S.tasks) || [], c = { roles: ag.length, run: 0, done: 0, idle: 0, blocked: 0, pend: 0, tPend: 0, tBlocked: 0, tDone: 0, tRun: 0 };
  ag.forEach(function (a) { if (a.status === "running") c.run++; else if (a.status === "completed") c.done++; else if (a.status === "blocked") c.blocked++; else if (a.status === "pending") c.pend++; else c.idle++; });
  ts.forEach(function (t) { var k = v2taskState(t); if (k === "done") c.tDone++; else if (k === "blocked") c.tBlocked++; else if (k === "running") c.tRun++; else c.tPend++; });
  return c;
}

function vOffice() {
  var root = h("div", { "data-v": "office", class: "v2o" });
  var kp = h("div", { class: "v2o-kpis", id: "v2Kpis", role: "group", "aria-label": "저장된 상태 요약" });
  var legend = h("div", { class: "v2o-legend", id: "v2Legend" });
  var tg = h("button", { class: "btn alt v2o-tg", type: "button", "aria-pressed": decoOn ? "true" : "false", on: { click: function (e) { decoOn = !decoOn; e.currentTarget.setAttribute("aria-pressed", decoOn ? "true" : "false"); e.currentTarget.textContent = decoOn ? "장식 움직임 끄기" : "장식 움직임 켜기"; startLoop(); } } }, decoOn ? "장식 움직임 끄기" : "장식 움직임 켜기");
  var wrap = h("div", { class: "office-wrap v2o-wrap" });
  officeSvg = sv("svg", { class: "office", viewBox: "0 0 720 520", role: "group", "aria-label": "픽셀 아트 오피스. 6개 부서 방과 사람 승인 구역. 각 역할 책상을 누르면 저장된 상태가 표시됩니다.", "shape-rendering": "crispEdges", "text-rendering": "geometricPrecision" });
  var art = v2defs() + v2r(0, 0, 720, 520, "#1f2b40") + v2r(4, 4, 712, 512, "url(#v2-corr)");
  V2_ROOMS.forEach(function (r) { art += v2roomArt(r); });
  art += v2meetArt();
  officeSvg.innerHTML = art;
  /* human approval table */
  var hg = sv("g", { class: "v2-human", tabindex: "0", role: "button", "data-id": "__human", style: "cursor:pointer", "aria-label": "사람 승인 구역. 누르면 승인 대기와 막힘 건수가 표시됩니다",
    on: { click: function () { v2select("__human"); }, keydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); v2select("__human"); } } } });
  hg.innerHTML = v2tableArt() + '<rect class="sel" x="226" y="432" width="248" height="70" rx="3" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4 2" opacity="0"/><rect x="226" y="432" width="248" height="70" fill="#000" fill-opacity="0"/>';
  officeSvg.appendChild(hg);
  sprites = {};
  var cnt = {};
  (S.agents || []).forEach(function (a, i) {
    var room = V2_ROOMS.filter(function (r) { return r.team === a.team; })[0], px, py, col;
    if (room) { var n = cnt[a.team] = cnt[a.team] || 0; cnt[a.team]++; px = room.x + V2_STX[n % 3]; py = room.y + 36 + (n >= 3 ? 0 : 0); col = room.c; }
    else if (a.team === "총괄") { px = 90; py = 410; col = "#334155"; }
    else { px = 630; py = 410; col = "#7f1d1d"; }
    var g = buildSprite(a, i, col);
    g.setAttribute("transform", "translate(" + px + "," + py + ")");
    officeSvg.appendChild(g);
    sprites[a.id] = { g: g, who: g.querySelector(".who"), dy: 0, ph: i * 1.7 };
  });
  wrap.appendChild(officeSvg);
  var sceneCol = h("div", { class: "v2o-scene" }, [
    h("div", { class: "v2o-sh" }, [h("div", { class: "v2o-st" }, [h("b", null, "AI교육 스튜디오"), h("span", null, "6개 부서 방 · 사람 승인 구역")]), legend, tg]),
    wrap,
    h("p", { class: "v2o-cap" }, "인물과 가구 배치, 움직임은 장식입니다. 모니터 화면 색과 이름표 점만 서버에 저장된 역할 상태를 나타내며, 실제 작업 위치나 실시간 진행이 아닙니다.")
  ]);
  var side = h("div", { class: "v2o-side" }, [
    h("section", { class: "v2o-box" }, [h("h2", null, "선택한 역할"), h("div", { id: "agentDetail", "aria-live": "polite" })]),
    h("section", { class: "v2o-box" }, [h("h2", null, "바로가기"), h("div", { class: "v2o-qa" }, [
      h("button", { class: "btn", type: "button", on: { click: function () { v2quick("writing"); } } }, "글쓰기 전략 화면 열기"),
      h("button", { class: "btn alt", type: "button", on: { click: function () { v2quick("promo"); } } }, "결정 워크벤치: 홍보 산출물"),
      h("button", { class: "btn alt", type: "button", on: { click: function () { v2quick("meet"); } } }, "임원회의 열기"),
      h("button", { class: "btn alt", type: "button", on: { click: function () { v2quick("decide"); } } }, "보고·결정·결과 보기")])]),
    h("section", { class: "v2o-box" }, [h("h2", null, "작업 피드"), h("div", { id: "v2Feed" })]),
    h("div", { id: "meetCard", class: "card v2o-meet" })
  ]);
  root.appendChild(kp);
  root.appendChild(h("div", { class: "v2o-main" }, [sceneCol, side]));
  root.appendChild(h("h2", { class: "v2o-h2" }, "역할 상태와 근거"));
  root.appendChild(h("div", { class: "agents", id: "agentList" }));
  v2dataSig = null; v2selSig = null;
  startLoop(); updateOffice();
  return root;
}
var v2dataSig = null, v2selSig = null;
function v2kpi(v, l, cls) { return h("div", { class: "v2o-k " + (cls || "") }, [h("b", null, String(v)), h("span", null, l)]); }
function v2legendDot(st, n) { return h("span", { class: "v2o-lg" }, [h("i", { style: "background:" + V2_ST_COLOR[st] }), V2_ST_LABEL[st] + " " + n]); }

function v2detail() {
  var d = document.getElementById("agentDetail"); if (!d) return;
  d.textContent = "";
  if (selAgent === "__human") {
    var c0 = v2counts();
    d.appendChild(h("div", { class: "v2o-dt" }, [h("h3", null, "사람 승인 구역"), h("span", { class: "pill s-observed" }, "사람 결정")]));
    d.appendChild(h("p", { class: "small" }, "결정과 변경 승인은 사람이 앱에서 직접 합니다. AI 역할은 초안과 제안까지만 만듭니다."));
    d.appendChild(h("dl", { class: "v2o-dl" }, [h("dt", null, "저장된 작업"), h("dd", null, "대기 " + c0.tPend + "건 · 막힘 " + c0.tBlocked + "건 · 완료 " + c0.tDone + "건"), h("dt", null, "승인 상태"), h("dd", null, "이 화면은 승인을 대신하지 않습니다.")]));
    d.appendChild(h("div", { class: "v2o-qa" }, [h("button", { class: "btn", type: "button", on: { click: function () { v2go("meet"); } } }, "임원회의 열기"), h("button", { class: "btn alt", type: "button", on: { click: function () { v2go("decide"); } } }, "보고·결정·결과 보기")]));
    return;
  }
  var a = (S.agents || []).filter(function (x) { return x.id === selAgent; })[0];
  if (!a) { d.appendChild(h("p", { class: "small v2o-empty" }, "오피스의 책상이나 아래 역할 목록을 누르면 저장된 상태, 업무, 근거가 여기에 표시됩니다.")); return; }
  var ev = a.lastEvidence ? (evById(a.lastEvidence) || snapById(a.lastEvidence)) : null;
  var tasks = (S.tasks || []).filter(function (t) { return (t.agentIds || []).indexOf(a.id) >= 0; });
  var note = { running: "서버 state에 '실행 중'으로 저장돼 있습니다.", completed: "저장된 기록 기준 완료입니다. 실제 게시를 뜻하지 않습니다.", blocked: "막힘: 사람 결정이나 외부 정보가 필요한 상태로 저장돼 있습니다.", idle: "대기: 호출 전이거나 지금 할 일이 없다는 뜻입니다. 상시 실행 중이 아닙니다.", pending: "대기열에 등록됐지만 아직 실행되지 않았습니다." }[a.status] || "저장된 상태 값입니다.";
  var act = v2roleAction(a);
  d.appendChild(h("div", { class: "v2o-dt" }, [h("h3", null, "#" + a.id + " " + a.name), pill(a.status)]));
  d.appendChild(h("p", { class: "small" }, a.team + (a.team === "총괄" || a.team === "심사" ? "" : "팀") + " · " + note));
  d.appendChild(h("dl", { class: "v2o-dl" }, [
    h("dt", null, "현재 업무"), h("dd", null, a.currentTask || "없음"),
    h("dt", null, "마지막 근거"), h("dd", null, a.lastEvidence ? [h("span", { class: "mono" }, a.lastEvidence), ev && (ev.claim || ev.source) ? " · " + (ev.claim || ev.source) : ""] : "없음 (실행 기록 없음)"),
    h("dt", null, "연결된 작업"), h("dd", null, tasks.length ? tasks.map(function (t) { return h("div", { class: "v2o-tl" }, [t.title + " ", pill(t.status)]); }) : "없음")
  ]));
  d.appendChild(h("div", { class: "v2o-qa" }, h("button", { class: "btn", type: "button", on: { click: function () { v2quick(act[1]); } } }, act[0])));
}
function v2feed() {
  var f = document.getElementById("v2Feed"); if (!f) return; f.textContent = "";
  var ts = (S.tasks || []).slice().reverse();
  if (!ts.length) { f.appendChild(h("p", { class: "small" }, "저장된 작업이 없습니다.")); return; }
  var list = h("div", { class: "v2o-feed" });
  ts.slice(0, 12).forEach(function (t) {
    var names = (t.agentIds || []).map(function (id) { var a = (S.agents || []).filter(function (x) { return x.id === id; })[0]; return a ? a.name : "#" + id; }).join(", ");
    var evs = (t.evidenceIds || []).slice(0, 2).join(", ");
    list.appendChild(h("div", { class: "v2o-fi " + v2taskState(t) }, [
      h("div", { class: "v2o-fh" }, [h("b", null, t.title), pill(t.status)]),
      t.note ? h("p", { class: "small" }, t.note) : null,
      h("p", { class: "small v2o-fm" }, [names ? "담당 역할: " + names : "담당 역할 없음", evs ? " · 근거 " + evs : ""])
    ]));
  });
  f.appendChild(list);
  f.appendChild(h("p", { class: "small v2o-fn" }, "'대기'는 아직 실행되지 않은 항목입니다. 수행 완료와 구분해서 표시합니다." + (ts.length > 12 ? " 최근 12건만 보여줍니다." : "")));
}
function v2roster() {
  var list = document.getElementById("agentList"); if (!list) return; list.textContent = "";
  (S.agents || []).forEach(function (a) {
    var ev = a.lastEvidence ? (evById(a.lastEvidence) || snapById(a.lastEvidence)) : null;
    list.appendChild(h("button", { class: "agent", type: "button", "data-id": a.id, "aria-pressed": "false", on: { click: function () { v2select(a.id); var dd = document.getElementById("agentDetail"); if (dd && dd.scrollIntoView) dd.scrollIntoView({ block: "nearest", behavior: "smooth" }); } } }, [
      h("div", { class: "t" }, [h("span", null, "#" + a.id + " " + a.name), pill(a.status)]),
      h("p", null, a.team + (a.team === "총괄" || a.team === "심사" ? "" : "팀") + " · " + (a.currentTask || "")),
      h("p", null, "근거: " + (a.lastEvidence ? a.lastEvidence + (ev && ev.claim ? " · " + ev.claim : ev && ev.source ? " · " + ev.source : "") : "없음 (실행 기록 없음)"))]));
  });
}
function updateOffice() {
  if (!S || !officeSvg || !document.getElementById("v2Kpis")) return;
  updateMeetCard();
  var c = v2counts();
  (S.agents || []).forEach(function (a) {
    var sp = sprites[a.id]; if (!sp) return;
    var st = String(a.status || "unknown").replace(/[^a-z-]/gi, "");
    if (sp.g.getAttribute("data-st") !== st) {
      sp.g.setAttribute("data-st", st);
      sp.g.setAttribute("class", "spr v2-st " + st);
      sp.g.querySelector(".scr").innerHTML = v2screen(st);
      sp.g.querySelector(".dot").setAttribute("fill", V2_ST_COLOR[st] || "#94a3b8");
      sp.g.querySelector(".ring").setAttribute("opacity", st === "running" ? "0.5" : "0");
      sp.g.setAttribute("aria-label", "#" + a.id + " " + a.name + ", " + a.team + ", 저장된 상태 " + (STATUS_KO[a.status] || a.status) + ". 누르면 상세 보기");
    }
  });
  var ds = JSON.stringify([S.agents, S.tasks, (S.evidence || []).length, (S.snapshots || []).length, pub()]);
  if (ds !== v2dataSig) {
    v2dataSig = ds;
    var kp = document.getElementById("v2Kpis");
    if (kp) { kp.textContent = ""; kp.appendChild(v2kpi(c.roles, "역할 수 (설계됨)")); kp.appendChild(v2kpi(c.tPend, "대기 작업 (미실행)", c.tPend ? "warn" : "")); kp.appendChild(v2kpi(c.tBlocked, "막힌 작업", c.tBlocked ? "bad" : "")); kp.appendChild(v2kpi(c.tDone, "완료 작업")); kp.appendChild(v2kpi(c.blocked, "막힌 역할 / " + c.roles, c.blocked ? "bad" : "")); }
    var lg = document.getElementById("v2Legend");
    if (lg) { lg.textContent = ""; ["running", "completed", "idle", "pending", "blocked"].forEach(function (k) { var n = k === "running" ? c.run : k === "completed" ? c.done : k === "idle" ? c.idle : k === "pending" ? c.pend : c.blocked; if (n || k === "running") lg.appendChild(v2legendDot(k, n)); }); }
    v2feed(); v2roster(); v2selSig = null;
  }
  var ss = selAgent + "|" + ds;
  if (ss !== v2selSig) {
    v2selSig = ss;
    v2detail();
    for (var id in sprites) sprites[id].g.querySelector(".sel").setAttribute("opacity", selAgent === id ? "1" : "0");
    var hg = officeSvg.querySelector(".v2-human .sel"); if (hg) hg.setAttribute("opacity", selAgent === "__human" ? "1" : "0");
    Array.prototype.forEach.call(document.querySelectorAll("#agentList .agent"), function (b) { var on = b.getAttribute("data-id") === selAgent; b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
}
function startLoop() {
  if (raf) cancelAnimationFrame(raf); raf = null;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, last = 0;
  if (!decoOn || reduce) { for (var k in sprites) { sprites[k].dy = 0; if (sprites[k].who) sprites[k].who.setAttribute("transform", "translate(0,0)"); } return; }
  function step(t) {
    raf = requestAnimationFrame(step);
    if (!officeSvg || !document.body.contains(officeSvg)) { cancelAnimationFrame(raf); raf = null; return; }
    if (t - last < 140) return; last = t;
    for (var id in sprites) { var s = sprites[id], dy = Math.round(Math.sin(t / 700 + s.ph) * 1.1); if (dy !== s.dy) { s.dy = dy; s.who.setAttribute("transform", "translate(0," + dy + ")"); } }
  }
  raf = requestAnimationFrame(step);
}
