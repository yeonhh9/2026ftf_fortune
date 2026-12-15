/* ziwei.js — 음력 변환 + 자미두수 명반(14주성·4화·좌보우필·문창문곡). calc.js 뒤에 로드. */
(function (root) {
'use strict';
var C = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./calc.js') : root.Calc;
var R = Math.PI / 180, DAY = 86400000, KST = 9 * 3600000;
function norm(x) { return ((x % 360) + 360) % 360; }

/* ---- 삭(신월) 시각 (Meeus ch.49) → UTC ms ---- */
function newMoonMs(k) {
  var T = k / 1236.85, T2 = T * T;
  var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T2 * T + 0.00000000073 * T2 * T2;
  var E = 1 - 0.002516 * T - 0.0000074 * T2;
  var M = norm(2.5534 + 29.10535670 * k - 0.0000014 * T2) * R;
  var Mp = norm(201.5643 + 385.81693528 * k + 0.0107582 * T2) * R;
  var F = norm(160.7108 + 390.67050284 * k - 0.0016118 * T2) * R;
  var Om = norm(124.7746 - 1.56375588 * k + 0.0020672 * T2) * R;
  var s = -0.40720 * Math.sin(Mp) + 0.17241 * E * Math.sin(M) + 0.01608 * Math.sin(2 * Mp) + 0.01039 * Math.sin(2 * F)
    + 0.00739 * E * Math.sin(Mp - M) - 0.00514 * E * Math.sin(Mp + M) + 0.00208 * E * E * Math.sin(2 * M)
    - 0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F) + 0.00056 * E * Math.sin(2 * Mp + M)
    - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F) + 0.00038 * E * Math.sin(M - 2 * F)
    - 0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(Om) - 0.00007 * Math.sin(Mp + 2 * M)
    + 0.00004 * Math.sin(2 * Mp - 2 * F) + 0.00004 * Math.sin(3 * M) + 0.00003 * Math.sin(Mp + M - 2 * F)
    + 0.00003 * Math.sin(2 * Mp + 2 * F) - 0.00003 * Math.sin(Mp + M + 2 * F) + 0.00003 * Math.sin(Mp - M + 2 * F)
    - 0.00002 * Math.sin(Mp - M - 2 * F) - 0.00002 * Math.sin(3 * Mp + M) + 0.00002 * Math.sin(4 * Mp);
  var jdUT = jde + s - 69 / 86400; // TT→UT (ΔT≈69s)
  return (jdUT - 2440587.5) * DAY;
}
function localDay(utcMs) { return Math.floor((utcMs + KST) / DAY); }
function dayOfCivil(y, m, d) { return Math.floor(Date.UTC(y, m - 1, d) / DAY); }
function winterSolsticeDay(y) {
  var t = C.findCrossing('Sun', 270, Date.UTC(y, 11, 15), Date.UTC(y, 11, 30));
  return localDay(t);
}
function hasZhongqi(startDay, endDay) { // 이 달(시작일~다음 달 시작일 전)에 중기(30°의 배수)가 있는가
  var a = C.sunApparent(C.jdOf(startDay * DAY - KST)), b = C.sunApparent(C.jdOf(endDay * DAY - KST));
  return Math.floor(a / 30) !== Math.floor(b / 30);
}
function newMoonDaysAround(y) {
  var k0 = Math.floor((y - 2000) * 12.3685) - 14, out = [];
  for (var k = k0; k < k0 + 40; k++) out.push(localDay(newMoonMs(k)));
  return out;
}

/* ---- 양력(시계의 날짜) → 음력 ---- */
function lunar(y, m, d) {
  var dayNo = dayOfCivil(y, m, d);
  var z0y = winterSolsticeDay(y) <= dayNo ? y : y - 1;
  var Z0 = winterSolsticeDay(z0y), Z1 = winterSolsticeDay(z0y + 1);
  var nm = newMoonDaysAround(z0y);
  var i0 = -1, i1 = -1;
  for (var i = 0; i < nm.length; i++) { if (nm[i] <= Z0) i0 = i; if (nm[i] <= Z1) i1 = i; }
  var n = i1 - i0, leapIdx = -1;
  if (n === 13) for (var j = 1; j < n; j++) { if (!hasZhongqi(nm[i0 + j], nm[i0 + j + 1])) { leapIdx = j; break; } }
  var labels = [], ly = z0y, lab = 11;
  labels.push({ m: 11, leap: false, y: ly });
  for (var q = 1; q <= n; q++) {
    if (q === leapIdx) { labels.push({ m: lab, leap: true, y: ly }); continue; }
    lab = lab % 12 + 1; if (lab === 1) ly++;
    labels.push({ m: lab, leap: false, y: ly });
  }
  var idx = 0;
  for (var t = 0; t <= n; t++) if (nm[i0 + t] <= dayNo) idx = t;
  var L = labels[idx];
  return { year: L.y, month: L.m, leap: L.leap, day: dayNo - nm[i0 + idx] + 1 };
}

/* ---- 자미두수 ---- */
var STEM = '갑을병정무기경신임계', BR = '자축인묘진사오미신유술해';
var NAYIN = ['금','화','목','토','금','화','수','토','금','목','수','토','화','목','수','금','화','목','토','금','화','수','토','금','목','수','토','화','목','수'];
var GUK = { '수': 2, '목': 3, '금': 4, '토': 5, '화': 6 };
var PALACE = ['명궁','형제','부처','자녀','재백','질액','천이','교우','관록','전택','복덕','부모'];
var HUA = { // 년간 → [록,권,과,기]
  0: ['염정','파군','무곡','태양'], 1: ['천기','천량','자미','태음'], 2: ['천동','천기','문창','염정'], 3: ['태음','천동','천기','거문'],
  4: ['탐랑','태음','우필','천기'], 5: ['무곡','탐랑','천량','문곡'], 6: ['태양','무곡','태음','천동'], 7: ['거문','태양','문곡','문창'],
  8: ['천량','자미','좌보','무곡'], 9: ['파군','거문','태음','탐랑']
};
function mod(a) { return ((a % 12) + 12) % 12; }
function ziwei(lunarDate, hourBranch, lunarYearStem) {
  var mo = lunarDate.month, dd = lunarDate.day;
  if (lunarDate.leap && dd > 15) mo = mo % 12 + 1; // 윤달 15일 이후는 다음 달 기준
  var ming = mod(2 + (mo - 1) - hourBranch), shen = mod(2 + (mo - 1) + hourBranch);
  var yb = [0, 5][0]; // placeholder
  var start = [2, 4, 6, 8, 0][lunarYearStem % 5];          // 寅궁 천간
  var stemOf = function (b) { return (start + mod(b - 2)) % 10; };
  var mStem = stemOf(ming);
  // 60갑자 인덱스 → 납음
  var idx = -1; for (var i = 0; i < 60; i++) if (i % 10 === mStem && i % 12 === ming) { idx = i; break; }
  var el = NAYIN[Math.floor(idx / 2)], n = GUK[el];
  var x = 0; while ((dd + x) % n !== 0) x++;
  var q = (dd + x) / n;
  var zi = mod(2 + (q - 1) + (x % 2 === 0 ? x : -x));
  var fu = mod(4 - zi);
  var stars = {};
  stars['자미'] = zi; stars['천기'] = mod(zi - 1); stars['태양'] = mod(zi - 3); stars['무곡'] = mod(zi - 4);
  stars['천동'] = mod(zi - 5); stars['염정'] = mod(zi - 8);
  stars['천부'] = fu; stars['태음'] = mod(fu + 1); stars['탐랑'] = mod(fu + 2); stars['거문'] = mod(fu + 3);
  stars['천상'] = mod(fu + 4); stars['천량'] = mod(fu + 5); stars['칠살'] = mod(fu + 6); stars['파군'] = mod(fu + 10);
  stars['좌보'] = mod(4 + (mo - 1)); stars['우필'] = mod(10 - (mo - 1));
  stars['문창'] = mod(10 - hourBranch); stars['문곡'] = mod(4 + hourBranch);
  var palaces = [];
  for (var k = 0; k < 12; k++) {
    var b = mod(ming - k), names = [];
    for (var s in stars) if (stars[s] === b) names.push(s);
    palaces.push({ name: PALACE[k], branch: b, branchName: BR[b], stem: stemOf(b), stars: names });
  }
  var hua = HUA[lunarYearStem % 10];
  var huaMap = {}; ['록', '권', '과', '기'].forEach(function (t, i) { huaMap[hua[i]] = '화' + t; });
  palaces.forEach(function (p) { p.stars = p.stars.map(function (s) { return huaMap[s] ? s + '(' + huaMap[s] + ')' : s; }); });
  return { ming: ming, shen: shen, element: el, guk: n, zi: zi, palaces: palaces, shenPalace: palaces.filter(function (p) { return p.branch === shen; })[0].name };
}

/* 입력(양력·시각·도시) → 음력 + 명반. 자시(23~01시)는 서울 경도 보정 후 시각으로 판단하고, 23시대는 다음 날 생일로 본다. */
function chartZiwei(inp) {
  var cc = C.CITY[inp.city], lonE = cc ? cc[0] : 135;
  var wall = C.ms(inp.y, inp.m, inp.d, inp.unknownTime ? 12 : inp.h, inp.unknownTime ? 0 : inp.mi);
  var utc = wall - C.tzHours(wall) * 3600000;
  var lmt = new Date(inp.unknownTime ? wall : utc + lonE * 4 * 60000);
  var Y = lmt.getUTCFullYear(), M = lmt.getUTCMonth() + 1, D = lmt.getUTCDate();
  var mins = lmt.getUTCHours() * 60 + lmt.getUTCMinutes();
  var hb = Math.floor(((mins + 60) % 1440) / 120);
  if (!inp.unknownTime && mins >= 23 * 60) { var nx = new Date(Date.UTC(Y, M - 1, D + 1)); Y = nx.getUTCFullYear(); M = nx.getUTCMonth() + 1; D = nx.getUTCDate(); }
  var lu = lunar(Y, M, D);
  var ys = ((lu.year - 4) % 10 + 10) % 10;
  if (inp.unknownTime) return { lunar: lu, yearStem: ys, chart: null };
  return { lunar: lu, yearStem: ys, hourBranch: hb, chart: ziwei(lu, hb, ys) };
}

/* 음력 → 양력. 없는 날짜(작은 달의 30일, 없는 윤달 등)면 null */
function solarFromLunar(ly, lm, leap, ld) {
  for (var t = Date.UTC(ly, 0, 1); t <= Date.UTC(ly + 1, 2, 1); t += DAY) {
    var d = new Date(t), l = lunar(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    if (l.year === ly && l.month === lm && l.leap === !!leap && l.day === ld) return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }
  return null;
}
/* 유년(그해의 흐름): 그해 지지의 궁이 본명반의 어느 궁인지 + 그해 천간의 4화가 앉은 궁 */
function flowYear(zc, year) {
  var stem = ((year - 4) % 10 + 10) % 10, branch = ((year - 4) % 12 + 12) % 12;
  var pal = zc.palaces.filter(function (p) { return p.branch === branch; })[0];
  var hua = HUA[stem], names = ['록', '권', '과', '기'], out = [];
  hua.forEach(function (star, i) {
    var at = zc.palaces.filter(function (p) { return p.stars.some(function (s) { return s.replace(/\(.*\)/, '') === star; }); })[0];
    out.push({ type: names[i], star: star, palace: at ? at.name : null });
  });
  return { year: year, stem: stem, branch: branch, palace: pal.name, hua: out };
}
var API = { flowYear: flowYear, solarFromLunar: solarFromLunar, newMoonMs: newMoonMs, lunar: lunar, ziwei: ziwei, chartZiwei: chartZiwei, winterSolsticeDay: winterSolsticeDay };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Ziwei = API;
})(typeof window !== 'undefined' ? window : this);
