(function () {
var NAME = '';
var R = null; /* 입력으로 만든 결과(카드·덕담·풀이). 계산에 실패하면 null이고 data.js 고정 문구로 보여 줘요 */
var HAS_CALC = !!(window.Calc && window.Ziwei && window.Phrases);
var wrap = document.getElementById('wrap');
var stage = document.getElementById('stage');
/* 폭은 390 고정, 높이는 기기에 맞춰 늘고 줄어요(최소 700). 배경 그림(390x844)은 꽉 차게 잘라 써요. */
var H = 844, ART = { k: 1, ox: 0, oy: 0 };
function fit() {
  var w = window.innerWidth, h = window.innerHeight;
  var s = Math.min(w / 390, h / 700);
  H = Math.round(h / s);
  wrap.style.height = H + 'px'; stage.style.height = H + 'px';
  wrap.style.transform = 'scale(' + s + ') translate(-50%,-50%)';
  if (H >= 844) { var k = H / 844; ART = { k: k, ox: Math.round((390 - 390 * k) / 2), oy: 0 }; }
  else ART = { k: 1, ox: 0, oy: Math.round((H - 844) / 2) };
  Array.prototype.forEach.call(document.querySelectorAll('.artb'), function (el) { el.style.transform = artT(); });
  placeHint();
}
function placeHint() {
  var u2 = document.getElementById('ui2'), form = document.getElementById('form'); if (!u2 || !form) return;
  u2.style.top = Math.min(artY(556), form.offsetTop - u2.offsetHeight - 10) + 'px';
}
function artT() { return 'translate(' + ART.ox + 'px,' + ART.oy + 'px) scale(' + ART.k + ')'; }
function artY(y) { return Math.round(ART.oy + y * ART.k); }
function artOpen() { return '<div class="abs artb" style="left:0;top:0;width:390px;height:844px;transform-origin:0 0;transform:' + artT() + '">'; }
window.addEventListener('resize', fit); fit();
function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
var T = [];
function later(fn, ms) { var id = setTimeout(fn, ms); T.push(id); }
function clearT() { T.forEach(clearTimeout); T = []; }
var go = {};

/* ---------- 입장 ---------- */
var O = null;
var COLS = 9, ROWS = 9;
function dparts(f) { var d = (f.bd || '').replace(/\D/g, ''); return { y: +d.slice(0, 4), m: +d.slice(4, 6), d: +d.slice(6, 8) }; }
function inputOf(f, dateOnly) {
  var p = dparts(f), t = (f.bt || '').replace(/\D/g, ''), tt = t.length === 3 ? '0' + t : t;
  var unk = dateOnly ? true : !!f.unk;
  return { calendar: f.cal === '음력' ? 'lunar' : 'solar', y: p.y, m: p.m, d: p.d, leap: f.cal === '음력' && !!f.leap,
    h: unk ? 12 : +tt.slice(0, 2), mi: unk ? 0 : +tt.slice(2, 4), unknownTime: unk,
    ampm: unk && !dateOnly ? ({ '오전': 'am', '오후': 'pm' })[f.ap] || null : null,
    city: dateOnly ? '서울' : (f.bp || '').trim(), gender: f.sx || '여성' };
}
var DCACHE = {};
function dateErr(f) {
  if (!HAS_CALC) return '';
  var k = [f.bd, f.cal, f.leap].join('|');
  if (!(k in DCACHE)) { try { var r = window.Calc.compute(inputOf(f, true)); DCACHE[k] = r && r.error ? r.error : ''; } catch (e) { DCACHE[k] = ''; } }
  return DCACHE[k];
}
function okBd(f) { return /^\d{4}[-./]?\d{2}[-./]?\d{2}$/.test((f.bd || '').trim()) && !dateErr(f); }
function okBt(f) { return f.unk || /^([01]?\d|2[0-3]):?[0-5]\d$/.test((f.bt || '').trim()); }
function okBp(f) { return window.CITIES.indexOf((f.bp || '').trim()) >= 0; }
function valid(f) { return okBd(f) && okBt(f) && okBp(f); }

go.out = function () {
  clearT(); R = null;
  O = { holes: [], cells: {}, phase: 'snow', done: false, f: { nm: '', bd: '', bt: '', bp: '', unk: false, sx: '여성', cal: '양력', leap: false, ap: '' }, lx: -999, ly: -999, down: false, pid: 0 };
  var opts = window.CITIES.map(function (c) { return '<option value="' + c + '">'; }).join('');
  stage.innerHTML =
    artOpen() + '<div id="ext" class="abs" style="left:0;top:0;width:390px;height:844px;transform-origin:206px 395px">' +
    '<img src="assets/tent-closed.webp" class="abs" style="left:0;top:0;width:390px;height:844px;pointer-events:none" alt="">' +
    '<img id="buried" src="assets/tent-buried.webp" class="abs" style="left:0;top:0;width:390px;height:844px;pointer-events:none;transition:opacity .5s ease;-webkit-mask-composite:source-in;mask-composite:intersect;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat" alt="">' +
    '<div id="glow" class="abs" style="left:40px;top:450px;width:330px;height:150px;background:radial-gradient(closest-side,rgba(255,185,95,.75),rgba(255,185,95,.3) 55%,rgba(255,185,95,0) 100%);mix-blend-mode:screen;opacity:0;pointer-events:none"></div>' +
    '<div id="cold" class="abs" style="left:0;top:0;width:390px;height:844px;background:#0a2a6a;mix-blend-mode:multiply;opacity:.3;pointer-events:none"></div>' +
    '<div id="parts" class="abs" style="left:0;top:0;width:390px;height:844px;pointer-events:none"></div></div></div>' +
    '<div class="abs" style="left:30px;top:0;width:350px;height:100%;overflow:hidden;pointer-events:none"><div class="sn" style="left:20px;animation-delay:-1s"></div><div class="sn" style="left:90px;animation-delay:-5s;width:3px;height:3px"></div><div class="sn" style="left:150px;animation-delay:-3s"></div><div class="sn" style="left:220px;animation-delay:-7s;width:3px;height:3px"></div><div class="sn" style="left:280px;animation-delay:-2s"></div><div class="sn" style="left:330px;animation-delay:-6s;width:3px;height:3px"></div></div>' +
    '<div id="ui1" class="abs" style="left:0;top:46px;width:390px;text-align:center;transition:opacity .6s;pointer-events:none"><h1 style="margin:0;font-size:40px;line-height:1.1;font-weight:400;color:#fff3d6;text-shadow:0 0 22px rgba(255,170,70,.65),0 3px 10px rgba(0,0,0,.6)">흰수염 점집</h1></div>' +
    '<div id="ui2" class="abs" style="left:0;top:' + artY(556) + 'px;width:390px;text-align:center;transition:opacity .6s;pointer-events:none"><div class="hint" style="filter:drop-shadow(0 3px 0 rgba(0,0,0,.45))"><span class="pxo" style="display:inline-block"><span id="hintT" class="pxi" style="display:block;padding:7px 14px 5px;font-size:13px;color:#3a2014">손가락으로 눈을 문질러 치워 보세요</span></span></div></div>' +
    '<form id="form" class="abs" style="left:20px;right:20px;bottom:16px;transition:opacity .6s,filter .5s;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))" onsubmit="return false"><div class="pxo"><div class="pxi">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;height:22px;padding:2px 10px 0;background:#3a2014;color:#fff3d6;font-size:13px"><span>INFORMATION</span><span style="color:#ffd27a">✦</span></div>' +
    '<div style="box-sizing:border-box;padding:8px 12px 10px;display:flex;flex-direction:column;gap:5px">' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label class="lb">이름 (선택)</label><input id="nm" class="in" type="text" maxlength="8" placeholder="예: 홍길동" autocomplete="off"></div>' +
    '<div><label class="lb">성별</label><select id="sx" class="in"><option>여성</option><option>남성</option></select></div></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label class="lb">생년월일</label><input id="bd" class="in" type="text" inputmode="numeric" placeholder="YYYY-MM-DD"></div>' +
    '<div><label class="lb">양력 / 음력</label><select id="cal" class="in"><option>양력</option><option>음력</option></select><label id="leapL" style="display:none;align-items:center;gap:6px;margin-top:4px;font-size:12px;color:#3a2014"><input id="leap" type="checkbox" style="width:16px;height:16px;margin:0">윤달이에요</label></div></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label class="lb">태어난 시각</label><input id="bt" class="in" type="text" inputmode="numeric" placeholder="HH:MM"><label style="display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px;color:#3a2014"><input id="unk" type="checkbox" style="width:16px;height:16px;margin:0">시각을 몰라요</label><select id="ap" class="in" style="display:none;margin-top:4px;height:30px"><option value="">오전/오후도 몰라요</option><option>오전</option><option>오후</option></select></div>' +
    '<div><label class="lb">태어난 곳 (시/군)</label><input id="bp" class="in" type="text" list="cities" placeholder="예: 수원, 속초"></div></div>' +
    '<div id="err" style="display:none;font-size:12px;line-height:1.4;color:#c4300f;min-height:0"></div>' +
    '<datalist id="cities">' + opts + '</datalist>' +
    '<button id="goBtn" type="button" class="pxb" style="display:none;height:42px;border:3px solid #3a2014;background:#ffd27a;color:#3a2014;font-size:16px;opacity:.55;transition:opacity .3s">점 보러 가기 ▶</button>' +
    '</div></div></div></form>' +
    '<div id="enterFl" class="fl abs" style="display:none;left:0;top:0;width:390px;height:100%;background:#ffd9a0;pointer-events:none"></div>';
  var form = document.getElementById('form');
  ['pointerdown', 'pointermove', 'pointerup'].forEach(function (ev) { form.addEventListener(ev, function (e) { e.stopPropagation(); }); });
  var bd = document.getElementById('bd'), bt = document.getElementById('bt'), bp = document.getElementById('bp'), unk = document.getElementById('unk'), sx = document.getElementById('sx');
  bd.addEventListener('input', function () { var d = bd.value.replace(/\D/g, '').slice(0, 8); bd.value = d.length > 6 ? d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6) : (d.length > 4 ? d.slice(0, 4) + '-' + d.slice(4) : d); O.f.bd = bd.value; updOut(); });
  bt.addEventListener('input', function () { var d = bt.value.replace(/\D/g, '').slice(0, 4); bt.value = d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d; O.f.bt = bt.value; updOut(); });
  bp.addEventListener('input', function () { O.f.bp = bp.value; updOut(); });
  bp.addEventListener('change', function () { O.f.bp = bp.value; updOut(); });
  unk.addEventListener('change', function () { O.f.unk = unk.checked; bt.disabled = unk.checked; bt.style.opacity = unk.checked ? .45 : 1; document.getElementById('ap').style.display = unk.checked ? 'block' : 'none'; updOut(); placeHint(); });
  sx.addEventListener('change', function () { O.f.sx = sx.value; });
  var nm = document.getElementById('nm'), cal = document.getElementById('cal'), leap = document.getElementById('leap'), ap = document.getElementById('ap');
  nm.addEventListener('input', function () { O.f.nm = nm.value; });
  cal.addEventListener('change', function () { O.f.cal = cal.value; if (cal.value !== '음력') { O.f.leap = false; leap.checked = false; } document.getElementById('leapL').style.display = cal.value === '음력' ? 'flex' : 'none'; updOut(); placeHint(); });
  leap.addEventListener('change', function () { O.f.leap = leap.checked; updOut(); });
  ap.addEventListener('change', function () { O.f.ap = ap.value; });
  document.getElementById('goBtn').addEventListener('click', function () {
    if (!valid(O.f)) return;
    O.phase = 'snow2'; startEnter(500, 3100);
  });
  stage.onpointerdown = function (e) { O.down = true; var q = pos(e); knock(q.x, q.y, true); };
  stage.onpointermove = function (e) { if (O.down) { var q = pos(e); knock(q.x, q.y, false); } };
  stage.onpointerup = stage.onpointerleave = function () { O.down = false; };
  updOut();
};
function pos(e) { var r = stage.getBoundingClientRect(); var k = 390 / r.width; return { x: ((e.clientX - r.left) * k - ART.ox) / ART.k, y: ((e.clientY - r.top) * k - ART.oy) / ART.k }; }
function startEnter(t1, t2) {
  later(function () { O.phase = 'enter'; document.getElementById('ext').className = 'abs zoom'; document.getElementById('ext').style.cssText += 'left:0;top:0;width:390px;height:844px;transform-origin:206px 395px'; document.getElementById('enterFl').style.display = 'block'; updOut(); }, t1);
  later(function () { go.inside(); }, t2);
}
function knock(x, y, tap) {
  if (O.phase !== 'snow' || O.done) return;
  if (x < 30 || x > 360 || y < 270 || y > 560) return;
  if (!tap && Math.hypot(x - O.lx, y - O.ly) < 22) return;
  O.lx = x; O.ly = y;
  var r = 34;
  if (O.holes.length < 220) O.holes.push({ x: Math.round(x), y: Math.round(y), r: r });
  for (var c = 0; c < COLS; c++) for (var w = 0; w < ROWS; w++) {
    var cx = 70 + c * 28 + 14, cy = 290 + w * 28 + 14;
    if (Math.hypot(cx - x, cy - y) < r * 0.7) O.cells[c + '_' + w] = 1;
  }
  var holder = document.getElementById('parts');
  for (var i = 0; i < 3; i++) {
    var p = document.createElement('div'); p.className = 'pt';
    var s = Math.round(7 + Math.random() * 11);
    p.style.cssText = 'left:' + Math.round(x - 30 + Math.random() * 60) + 'px;top:' + Math.round(y - 20 + Math.random() * 30) + 'px;width:' + s + 'px;height:' + s + 'px;--dx:' + Math.round((Math.random() - .5) * 26) + 'px;--dy:' + Math.round(50 + Math.random() * 90) + 'px;animation-duration:' + (0.8 + Math.random() * .5).toFixed(2) + 's;animation-delay:' + (Math.random() * .12).toFixed(2) + 's';
    holder.appendChild(p); (function (el) { setTimeout(function () { el.remove(); }, 2200); })(p);
  }
  var cover = Object.keys(O.cells).length / (COLS * ROWS);
  if (cover >= 0.6) {
    O.done = true;
    if (valid(O.f)) startEnter(900, 3500); else O.phase = 'wait';
  }
  updOut();
}
function updOut() {
  var s = O; var wait = s.phase === 'wait';
  var cover = Math.min(1, Object.keys(s.cells).length / (COLS * ROWS) / 0.6);
  var p = s.done ? 1 : cover;
  var layers = s.holes.map(function (h) { return 'radial-gradient(circle ' + h.r + 'px at ' + h.x + 'px ' + h.y + 'px,transparent 50%,#000 100%)'; });
  var m = layers.length ? layers.join(',') : 'linear-gradient(#000,#000)';
  var b = document.getElementById('buried'); if (!b) return;
  b.style.webkitMaskImage = m; b.style.maskImage = m; b.style.opacity = s.done ? 0 : 1;
  document.getElementById('cold').style.opacity = (0.3 * (1 - p * p)).toFixed(2);
  document.getElementById('glow').style.opacity = (0.7 * p * p * p).toFixed(2);
  var showUi = (s.phase === 'snow' || wait) ? 1 : 0;
  document.getElementById('ui1').style.opacity = showUi; document.getElementById('ui2').style.opacity = showUi;
  document.getElementById('hintT').textContent = wait ? '눈을 다 치웠어요! 정보를 채워 주세요' : '손가락으로 눈을 문질러 치워 보세요';
  var form = document.getElementById('form');
  form.style.opacity = showUi;
  form.style.pointerEvents = showUi ? 'auto' : 'none';
  form.style.filter = wait ? 'drop-shadow(0 0 3px rgba(255,201,107,.95)) drop-shadow(0 0 16px rgba(255,170,70,.8)) drop-shadow(0 4px 0 rgba(0,0,0,.45))' : 'drop-shadow(0 4px 0 rgba(0,0,0,.45))';
  [['bd', okBd], ['bt', okBt], ['bp', okBp]].forEach(function (a) {
    var el = document.getElementById(a[0]); var ok = a[1](s.f); var bad = wait && !ok;
    el.style.borderColor = bad ? '#e8731c' : '#3a2014'; el.style.boxShadow = bad ? '0 0 0 3px rgba(255,150,40,.55)' : 'none';
  });
  var er = document.getElementById('err'), em = '';
  if (wait) { if (/^\d{4}[-./]?\d{2}[-./]?\d{2}$/.test((s.f.bd || '').trim())) em = dateErr(s.f); }
  er.textContent = em; er.style.display = em ? 'block' : 'none';
  var g = document.getElementById('goBtn'); g.style.display = wait ? 'flex' : 'none'; g.style.opacity = valid(s.f) ? 1 : .55;
  placeHint();
}

/* ---------- 천막 안 ---------- */
function prepare() {
  R = null; NAME = (O.f.nm || '').trim();
  if (!HAS_CALC) return;
  try {
    var inp = inputOf(O.f), ch = window.Calc.compute(inp);
    if (ch.error) return;
    var zw = window.Ziwei.chartZiwei({ y: ch.input.y, m: ch.input.m, d: ch.input.d, h: inp.h, mi: inp.mi, unknownTime: inp.unknownTime, city: inp.city });
    var sky = window.Calc.yearSky(2027, ch.dasha);
    var r = window.Phrases.build(ch, zw, sky, NAME);
    if (r.life.length === 10 && r.y27.length === 11) { R = r; window.CARDS = { life: r.life, y27: r.y27 }; }
  } catch (e) { if (window.console) console.error(e); R = null; }
  if (!R) window.CARDS = window.CARDS_STATIC;
}
go.inside = function () {
  clearT(); prepare(); stage.onpointerdown = stage.onpointermove = stage.onpointerup = stage.onpointerleave = null;
  var ln = 0;
  function draw() {
    stage.innerHTML =
      '<div class="st abs" style="left:0;top:0;width:390px;height:100%;overflow:hidden;background:#2a0f08">' +
      '' + artOpen() + '<img src="assets/inside.webp" class="abs" style="left:0;top:0;width:390px;height:844px" alt=""></div>' +
      (ln === 2 ? '<div class="abs" style="left:24px;right:24px;bottom:148px;display:flex;flex-direction:column;gap:12px;filter:drop-shadow(0 3px 0 rgba(0,0,0,.45))"><div id="c1" class="pxo" style="cursor:pointer"><span class="pxi" style="display:flex;align-items:center;gap:8px;height:48px;padding:3px 16px 0;font-size:16px;color:#3a2014"><span style="color:#d83a34">▶</span>타고난 나에 대해 듣는다</span></div><div id="c2" class="pxo" style="cursor:pointer"><span class="pxi" style="display:flex;align-items:center;gap:8px;height:48px;padding:3px 16px 0;font-size:16px;color:#3a2014"><span style="color:#d83a34">▶</span>2027 새해 흐름을 듣는다</span></div></div>' : '') +
      '<div id="dlg" class="abs" style="left:14px;right:14px;bottom:22px;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45));cursor:pointer"><div class="pxo"><div class="pxi" style="padding:2px"><div style="position:relative;box-sizing:border-box;min-height:78px;border:2px solid #c9a06a;padding:20px 16px 14px;font-size:17px;line-height:1.6;color:#3a2014;word-break:keep-all;white-space:pre-line">' +
      (ln === 0 ? '어서 오너라, ' + (HAS_CALC ? window.Phrases.callName(NAME) : (NAME ? NAME + '님' : '손님')) + '.\n너에 대해 이야기해 주마.' : (ln === 1 ? '점을 보기 전에 하나만 일러 두마.\n이 점괘는 재미로 보는 것이라 충분한 근거가 있는 건 아니니, 가볍게 들으려무나.' : '듣고 싶은 이야기를 골라 보려무나.')) +
      '<span class="hint" style="position:absolute;right:10px;bottom:2px;font-size:12px;color:#d83a34;opacity:' + (ln < 2 ? 1 : 0) + '">▼</span></div></div></div><div class="pxo abs" style="left:12px;top:-15px"><div style="display:flex;align-items:center;justify-content:center;height:22px;padding:2px 14px 0;background:#ffd27a;color:#3a2014;font-size:13px">흰수염</div></div></div>' +
      '<div class="ar abs" style="left:0;top:0;width:390px;height:100%;background:#ffd9a0"></div></div>';
    document.getElementById('dlg').onclick = function () { if (ln < 2) { ln++; draw(); } };
    if (ln === 2) { document.getElementById('c1').onclick = function () { go.cards('life', 0, 'save'); }; document.getElementById('c2').onclick = function () { go.cards('y27', 0, 'save'); }; }
  }
  draw();
};

/* ---------- 카드 ---------- */
var C = null;
window.CARDS_STATIC = window.CARDS;
var LABEL = { life: '타고난 나', y27: '2027 새해' };
var OTHER = { life: '2027 운세도 확인하기', y27: '평생 운세도 확인하기' };
go.cards = function (mode, idx, stg, dir) {
  clearT(); C = { mode: mode, idx: idx, stage: stg, dir: dir || 1, x0: 0 };
  drawCards();
};
var BTN = 'height:54px;background:#fff3d6;color:#4a2c1a;font-size:17px;';
function drawCards() {
  if (C.stage === 'page') return drawPage();
  var D = window.CARDS[C.mode], total = D.length, idx = C.idx, isEnd = idx >= total;
  var segs = ''; for (var i = 0; i < total; i++) segs += '<div style="flex:1;height:5px;border-radius:3px;background:' + (i <= idx ? '#ffd27a' : 'rgba(255,243,214,.3)') + '"></div>';
  var h = '<div class="abs" style="left:0;top:0;width:390px;height:100%;background-color:#2a1710;background-image:radial-gradient(rgba(255,233,168,.09) 1.5px,transparent 1.5px);background-size:26px 26px;touch-action:pan-y">' +
    '<div class="abs" style="left:20px;right:20px;top:20px;display:flex;flex-direction:column;gap:10px;pointer-events:none"><div style="display:flex;gap:4px">' + segs + '</div><div style="display:flex;align-items:center;justify-content:space-between"><span style="padding-top:3px;font-size:15px;color:#ffd27a">' + LABEL[C.mode] + '</span><span style="padding-top:3px;font-size:15px;color:#ffe9a8">' + (isEnd ? total : idx + 1) + ' / ' + total + '</span></div></div>';
  var sx = C.dir > 0 ? 40 : -40;
  if (!isEnd) {
    var c = D[idx];
    h += '<div id="cs" class="cin abs" style="--sx:' + sx + 'px;left:28px;right:28px;top:104px;bottom:106px;box-sizing:border-box;padding:8px 6px 24px 0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#ffd27a transparent">' +
      '<h2 style="margin:0;padding-top:3px;font-size:26px;line-height:1.35;color:#ffd27a;word-break:keep-all;font-weight:400">' + esc(c.t) + '</h2><div style="width:56px;height:4px;background:#e0533f;margin:14px 0 20px"></div>' +
      '<p style="margin:0;font-family:\'MG Rounded\',sans-serif;font-size:18px;line-height:1.85;color:#fff3d6;word-break:keep-all;white-space:pre-line">' + esc(c.b) + '</p>' +
      '<div style="margin-top:26px;padding:13px 14px 11px;border:2px dashed rgba(255,210,122,.65);font-family:\'MG Rounded\',sans-serif;font-size:16px;line-height:1.6;color:#ffe9a8;word-break:keep-all"><b style="color:#ff8a6b;font-weight:400">작은 팁</b> ' + esc(c.tip) + '</div></div>' +
      '<div class="abs" style="left:28px;right:28px;bottom:28px;display:flex;gap:10px"><button id="prev" class="pxb" style="flex:0 0 90px;height:54px;background:#fff3d6;color:#4a2c1a;font-size:16px;opacity:' + (idx === 0 ? 0 : 1) + ';pointer-events:' + (idx === 0 ? 'none' : 'auto') + '">◀ 이전</button><button id="next" class="pxb" style="flex:1;height:54px;background:#ffd27a;color:#4a2c1a;font-size:18px">' + (idx === total - 1 ? '마지막으로 ▶' : '다음 카드 ▶') + '</button></div>';
  } else {
    var tt = C.stage === 'save' ? '여기까지예요' : (C.stage === 'more' ? '더 볼까요?' : '자세한 풀이');
    var bb = C.stage === 'save' ? '들려준 이야기를 가져가고 싶으면 저장해 두세요.' : (C.stage === 'more' ? '더 듣고 싶은 이야기를 골라요. 다 들었다면 산타에게 돌아가요.' : '어느 이야기로 더 볼까요?');
    h += '<div class="cin abs" style="--sx:' + sx + 'px;left:28px;right:28px;top:112px"><h2 style="margin:0;padding-top:3px;font-size:26px;line-height:1.35;color:#ffd27a;font-weight:400">' + tt + '</h2><div style="width:56px;height:4px;background:#e0533f;margin:14px 0 20px"></div><p style="margin:0;font-family:\'MG Rounded\',sans-serif;font-size:19px;line-height:1.85;color:#fff3d6;word-break:keep-all">' + bb + '</p></div>' +
      '<div class="abs" style="left:28px;right:28px;bottom:28px;display:flex;flex-direction:column;gap:10px">';
    if (C.stage === 'save') h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button id="saveImg" class="pxb" style="' + BTN + 'font-size:16px">이미지로 저장</button><button id="copyTxt" class="pxb" style="' + BTN + 'font-size:16px">텍스트 복사</button></div><button id="toMore" class="pxb" style="height:54px;background:#ffd27a;color:#4a2c1a;font-size:18px">다음 ▶</button>';
    if (C.stage === 'more') h += '<button id="toDetail" class="pxb" style="' + BTN + '">자세한 풀이 보기</button><button id="sw" class="pxb" style="' + BTN + '">' + OTHER[C.mode] + '</button><button id="toFw" class="pxb" style="height:54px;background:#ffd27a;color:#4a2c1a;font-size:18px">마무리하고 산타에게 가기 ▶</button>';
    if (C.stage === 'detail') h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="pxb dtl" data-k="saju" style="' + BTN + 'font-size:16px">사주</button><button class="pxb dtl" data-k="ziwei" style="' + BTN + 'font-size:16px">자미두수</button><button class="pxb dtl" data-k="west" style="' + BTN + 'font-size:16px">탄생 별자리</button><button class="pxb dtl" data-k="vedic" style="' + BTN + 'font-size:16px">인도 별자리</button></div><button id="toMore" class="pxb" style="height:54px;background:#ffd27a;color:#4a2c1a;font-size:18px">◀ 돌아가기</button>';
    h += '</div>';
  }
  h += '</div>';
  stage.innerHTML = h;
  function $(id) { return document.getElementById(id); }
  var n = function (d) { return function () { var t = C.idx + d; if (t < 0 || t > total) return; C.idx = t; C.dir = d; drawCards(); }; };
  if ($('prev')) $('prev').onclick = n(-1);
  if ($('next')) $('next').onclick = n(1);
  if ($('toMore')) $('toMore').onclick = function () { C.stage = 'more'; C.dir = 1; drawCards(); };
  Array.prototype.forEach.call(document.querySelectorAll('.dtl'), function (b) { b.onclick = function () { C.key = b.getAttribute('data-k'); C.stage = 'page'; C.dir = 1; drawCards(); }; });
  if ($('toDetail')) $('toDetail').onclick = function () { C.stage = 'detail'; C.dir = 1; drawCards(); };
  if ($('sw')) $('sw').onclick = function () { go.cards(C.mode === 'life' ? 'y27' : 'life', 0, 'save'); };
  if ($('toFw')) $('toFw').onclick = function () { go.farewell(); };
  if ($('copyTxt')) $('copyTxt').onclick = copyText;
  if ($('saveImg')) $('saveImg').onclick = saveImage;
  stage.onpointerdown = function (e) { C.x0 = e.clientX; };
  stage.onpointerup = function (e) { var dx = e.clientX - C.x0; if (Math.abs(dx) < 50) return; if (e.target.closest && e.target.closest('button')) return; var t = C.idx + (dx < 0 ? 1 : -1); if (t < 0 || t > total) return; C.dir = dx < 0 ? 1 : -1; C.idx = t; drawCards(); };
  stage.onpointermove = stage.onpointerleave = null;
}
function drawPage() {
  var d = R ? R.detail(C.key) : { title: '', body: '' };
  var body = d.body || '이 풀이는 입력하신 정보로 계산하지 못했어요.';
  stage.innerHTML = '<div class="abs" style="left:0;top:0;width:390px;height:100%;background-color:#2a1710;background-image:radial-gradient(rgba(255,233,168,.09) 1.5px,transparent 1.5px);background-size:26px 26px">' +
    '<div id="cs" class="cin abs" style="--sx:40px;left:28px;right:28px;top:28px;bottom:106px;box-sizing:border-box;padding:8px 6px 24px 0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#ffd27a transparent">' +
    '<h2 style="margin:0;padding-top:3px;font-size:26px;line-height:1.35;color:#ffd27a;word-break:keep-all;font-weight:400">' + esc(d.title) + '</h2><div style="width:56px;height:4px;background:#e0533f;margin:14px 0 20px"></div>' +
    '<p style="margin:0;font-family:\'MG Rounded\',sans-serif;font-size:17px;line-height:1.85;color:#fff3d6;word-break:keep-all;white-space:pre-line">' + esc(body) + '</p></div>' +
    '<div class="abs" style="left:28px;right:28px;bottom:28px"><button id="pgBack" class="pxb" style="height:54px;width:100%;background:#ffd27a;color:#4a2c1a;font-size:18px">◀ 돌아가기</button></div></div>';
  document.getElementById('pgBack').onclick = function () { C.stage = 'detail'; C.dir = -1; drawCards(); };
  stage.onpointerdown = stage.onpointermove = stage.onpointerup = stage.onpointerleave = null;
}
function fullText() {
  return LABEL[C.mode] + '\n\n' + window.CARDS[C.mode].map(function (c) { return '■ ' + c.t + '\n' + c.b + '\n작은 팁: ' + c.tip; }).join('\n\n');
}
function copyText() {
  var t = fullText();
  function ok() { toast('복사했어요'); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fb); else fb();
  function fb() { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('복사하지 못했어요'); } a.remove(); }
}
function toast(m) {
  var d = document.createElement('div'); d.textContent = m;
  d.style.cssText = 'position:absolute;left:50%;bottom:160px;transform:translateX(-50%);background:#fff3d6;color:#3a2014;padding:10px 16px 8px;font-size:14px;z-index:9';
  stage.appendChild(d); setTimeout(function () { d.remove(); }, 1600);
}
function saveImage() {
  var W = 780, pad = 56, f = '34px "MG Rounded", sans-serif', lh = 56;
  var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  var lines = [];
  function wrapT(text, font, color, gap) {
    ctx.font = font;
    text.split('\n').forEach(function (para) {
      var cur = '';
      para.split('').forEach(function (ch) { if (ctx.measureText(cur + ch).width > W - pad * 2) { lines.push({ t: cur, f: font, c: color }); cur = ch; } else cur += ch; });
      lines.push({ t: cur, f: font, c: color });
    });
    if (gap) lines.push({ t: '', f: font, c: color });
  }
  wrapT(LABEL[C.mode], '48px "MG Pixel", sans-serif', '#ffd27a', true);
  window.CARDS[C.mode].forEach(function (c) { wrapT(c.t, '40px "MG Pixel", sans-serif', '#ffd27a', false); wrapT(c.b, f, '#fff3d6', false); wrapT('작은 팁: ' + c.tip, f, '#ffe9a8', true); });
  cv.width = W; cv.height = pad * 2 + lines.length * lh;
  ctx.fillStyle = '#2a1710'; ctx.fillRect(0, 0, cv.width, cv.height);
  lines.forEach(function (l, i) { ctx.font = l.f; ctx.fillStyle = l.c; ctx.textBaseline = 'top'; ctx.fillText(l.t, pad, pad + i * lh); });
  var a = document.createElement('a'); a.download = '흰수염점집_' + LABEL[C.mode] + '.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
}

/* ---------- 마무리 ---------- */
go.farewell = function () {
  clearT(); stage.onpointerdown = stage.onpointermove = stage.onpointerup = stage.onpointerleave = null;
  var lines = R ? R.santa : ['내가 준비한 점괘는 여기까지다.',
    '2026년은 너에게 하고 싶은 걸 하면서도 "이래도 되나" 하고 한 번 더 따져 보느라 마음이 바빴던 한 해였을 거다.',
    '올해는 배우고 생각하는 시간이 한 겹 더 켜지고, 가을엔 차분히 쌓아 둔 모습이 사람들 앞에 환하게 열릴 테니, 그 마음 그대로 빛나는 한 해가 되도록 응원하마!',
    '마지막으로, 올해 다짐을 복채로 내고 가려무나.'];
  var LAST = lines.length - 1;
  var F = { phase: 'talk', ln: 0, pledge: '' };
  function dlg(text, arrow) {
    return '<div id="dlg" class="abs" style="left:14px;right:14px;bottom:22px;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45));cursor:pointer"><div class="pxo"><div class="pxi" style="padding:2px"><div style="position:relative;box-sizing:border-box;min-height:78px;border:2px solid #c9a06a;padding:20px 16px 20px;font-size:17px;line-height:1.6;color:#3a2014;word-break:keep-all">' + esc(text) + '<span class="hint" style="position:absolute;right:10px;bottom:2px;font-size:12px;color:#d83a34;opacity:' + (arrow ? 1 : 0) + '">▼</span></div></div></div><div class="pxo abs" style="left:12px;top:-15px"><div style="display:flex;align-items:center;justify-content:center;height:22px;padding:2px 14px 0;background:#ffd27a;color:#3a2014;font-size:13px">흰수염</div></div></div>';
  }
  function draw() {
    var base = '<div class="abs" style="left:0;top:0;width:390px;height:100%;background:#2a0f08">' + artOpen() + '<img src="assets/inside.webp" class="abs" style="left:0;top:0;width:390px;height:844px" alt=""></div>';
    var h = base;
    if (F.phase === 'talk') h += dlg(lines[F.ln], F.ln < LAST);
    if (F.phase === 'fee') h += dlg(lines[LAST], false) + '<div class="abs" style="left:0;top:380px;width:390px;text-align:center"><div id="pill" class="hint" style="display:inline-block;filter:drop-shadow(0 3px 0 rgba(0,0,0,.45));cursor:pointer"><span class="pxo" style="display:inline-block"><span class="pxi" style="display:block;padding:11px 20px 9px;font-size:17px;color:#3a2014">흰수염에게 복채 내기</span></span></div></div>';
    if (F.phase === 'write') h += '<div class="gr abs" style="left:18px;right:18px;top:150px;filter:drop-shadow(0 4px 0 rgba(0,0,0,.5))"><div class="pxo"><div class="pxi"><div style="display:flex;align-items:center;justify-content:space-between;height:26px;padding:3px 10px 0;background:#3a2014;color:#fff3d6;font-size:14px"><span>복채 내기</span><span id="x" style="color:#ffd27a;cursor:pointer;font-size:16px">✕</span></div><div style="box-sizing:border-box;padding:14px 16px 16px;display:flex;flex-direction:column;gap:10px"><div style="font-size:15px;color:#3a2014">올해 다짐을 적어 주세요</div><textarea id="pl" maxlength="120" placeholder="예: 올해는 하나를 정해서 꾸준히 해 볼게요." style="box-sizing:border-box;width:100%;height:170px;resize:none;border:2px solid #3a2014;border-radius:0;background:#fffaf0;font-family:\'MG Rounded\',sans-serif;font-size:17px;line-height:1.6;color:#3a2014;padding:10px 12px">' + esc(F.pledge) + '</textarea><div style="display:flex;justify-content:space-between;font-family:\'MG Rounded\',sans-serif;font-size:13px;color:rgba(58,32,20,.6)"><span>복채는 마음으로 받아요</span><span id="cnt">' + F.pledge.length + ' / 120</span></div><button id="pay" type="button" class="pxb" style="height:50px;border:3px solid #3a2014;background:#ffd27a;color:#3a2014;font-size:17px;opacity:' + (F.pledge.trim() ? 1 : .5) + '">복채 지불하기 ▶</button></div></div></div></div>';
    if (F.phase === 'paid') h += dlg('다짐은 잘 받았다. 그 마음 잊지 말고, 복 많이 받고 가거라!', true) + '<div class="ar abs" style="left:0;top:0;width:390px;height:100%;background:#ffd9a0"></div>';
    h += '</div>';
    if (F.phase === 'out') h = '<div class="abs" style="left:0;top:0;width:390px;height:100%;background:#050b1e">' + artOpen() + '<img src="assets/tent-closed.webp" class="abs" style="left:0;top:0;width:390px;height:844px" alt=""></div><div class="abs" style="left:30px;top:0;width:350px;height:100%;overflow:hidden;pointer-events:none"><div class="sn" style="left:20px;animation-delay:-1s"></div><div class="sn" style="left:90px;animation-delay:-5s;width:3px;height:3px"></div><div class="sn" style="left:150px;animation-delay:-3s"></div><div class="sn" style="left:220px;animation-delay:-7s;width:3px;height:3px"></div><div class="sn" style="left:280px;animation-delay:-2s"></div><div class="sn" style="left:330px;animation-delay:-6s;width:3px;height:3px"></div></div><div class="abs" style="left:0;top:46px;width:390px;text-align:center"><h1 style="margin:0;font-size:40px;line-height:1.1;font-weight:400;color:#fff3d6;text-shadow:0 0 22px rgba(255,170,70,.65),0 3px 10px rgba(0,0,0,.6)">흰수염 점집</h1></div><div class="abs" style="left:0;top:556px;width:390px;text-align:center"><span class="pxo" style="display:inline-block;filter:drop-shadow(0 3px 0 rgba(0,0,0,.45))"><span class="pxi" style="display:block;padding:9px 16px 7px;font-size:15px;color:#3a2014">새해 복 많이 받으세요</span></span></div><button id="again" class="pxb abs" style="left:20px;right:20px;bottom:24px;height:50px;background:#fff3d6;color:#4a2c1a;font-size:16px">처음으로</button></div>';
    stage.innerHTML = h;
    var d = document.getElementById('dlg');
    if (d) d.onclick = function () {
      if (F.phase === 'talk') { if (F.ln < LAST) F.ln++; else F.phase = 'fee'; draw(); }
      else if (F.phase === 'paid') { F.phase = 'out'; draw(); }
    };
    if (F.phase === 'talk' && F.ln === LAST) { }
    var pill = document.getElementById('pill'); if (pill) pill.onclick = function () { F.phase = 'write'; draw(); };
    var x = document.getElementById('x'); if (x) x.onclick = function () { F.phase = 'fee'; draw(); };
    var pl = document.getElementById('pl');
    if (pl) { pl.oninput = function () { F.pledge = pl.value; document.getElementById('cnt').textContent = F.pledge.length + ' / 120'; document.getElementById('pay').style.opacity = F.pledge.trim() ? 1 : .5; }; }
    var pay = document.getElementById('pay');
    if (pay) pay.onclick = function () { if (!F.pledge.trim()) return; try { localStorage.setItem('pledge2027', F.pledge); } catch (e) {} F.phase = 'paid'; draw(); };
    var ag = document.getElementById('again'); if (ag) ag.onclick = function () { go.out(); };
  }
  draw();
};

go.out();
})();
