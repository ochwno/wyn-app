// wyn 일정 앱 화면 로직. 일정과 곡 목록은 data.js에서만 고치면 돼.
(function () {
  "use strict";
  var D = window.WYN_DATA;
  // 버전은 index.html의 app.js?v= 하나에서만 읽는다 (따로 적지 않음).
  var APP_VER = (function () {
    var cur = document.currentScript && document.currentScript.src;
    var m = /[?&]v=(\d+)/.exec(cur || "");
    if (!m) {
      var tags = document.querySelectorAll('script[src*="app.js"]');
      for (var i = 0; i < tags.length && !m; i++) m = /[?&]v=(\d+)/.exec(tags[i].getAttribute("src") || "");
    }
    return m ? "v" + m[1] : "";
  })();
  var COLORS = D.colors;
  var WD = ["일", "월", "화", "수", "목", "금", "토"];

  // ---------- 저장 (localStorage) ----------
  var KEY_CHECKS = "wyn.checks.v1";
  var KEY_SETLISTS = "wyn.setlists.v1";
  var KEY_LEGEND = "wyn.legendHidden.v1";
  var KEY_SOMEDAY = "wyn.someday.v1";
  var KEY_SOMEDAY_OPEN = "wyn.somedayOpen.v1";
  var KEY_CL_FOLD = "wyn.clFold.v1";
  var KEY_REVIEWS = "wyn.reviews.v1";
  function load(key) { try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) { return {}; } }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  var checks = load(KEY_CHECKS);
  var setlists = load(KEY_SETLISTS);
  var legendHidden = load(KEY_LEGEND);
  var clFold = load(KEY_CL_FOLD);
  var reviews = load(KEY_REVIEWS);
  try { localStorage.removeItem("wyn.hidden.v1"); } catch (e) {}

  function defaultSomedayItems() {
    return (D.someday || []).map(function (label, i) {
      return { id: "seed-" + i, label: label, done: !!checks["someday:" + label] };
    });
  }
  function loadSomedayItems() {
    try {
      var raw = localStorage.getItem(KEY_SOMEDAY);
      if (raw != null) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items)) return parsed.items;
      }
    } catch (e) {}
    var seeded = defaultSomedayItems();
    save(KEY_SOMEDAY, { items: seeded });
    return seeded;
  }
  function saveSomedayItems() { save(KEY_SOMEDAY, { items: somedayItems }); }
  function loadSomedayOpen() {
    try {
      var raw = localStorage.getItem(KEY_SOMEDAY_OPEN);
      if (raw === "1" || raw === "true") return true;
      if (raw === "0" || raw === "false") return false;
      if (raw) {
        var p = JSON.parse(raw);
        if (typeof p === "boolean") return p;
        if (p && typeof p.open === "boolean") return p.open;
      }
    } catch (e) {}
    return false;
  }
  function saveSomedayOpen() {
    try { localStorage.setItem(KEY_SOMEDAY_OPEN, somedayOpen ? "1" : "0"); } catch (e) {}
  }
  var somedayItems = loadSomedayItems();
  var somedayOpen = loadSomedayOpen();
  var somedayDraft = "";

  // 화면 상태 (저장 안 함)
  var weekSel = {};
  var selDay = {};

  // ---------- 도우미 ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function rank(e) {
    if (e[0] === "live") return 0;
    if (e[0] === "unit" || e[0] === "group") return 1;
    if (e[0] === "appt") return 2;
    if (e[0] === "me") return 3;
    if (e[0] === "study") return 4;
    return 5;
  }
  function tm(e) { var r = /^(\d{1,2}):(\d{2})/.exec(e[1]); return r ? parseInt(r[1], 10) * 60 + parseInt(r[2], 10) : 9999; }
  function order(xs) { return xs.slice().sort(function (a, b) { return rank(a) - rank(b) || tm(a) - tm(b); }); }
  function monthParts(key) { return key.split("-").map(function (s) { return parseInt(s, 10); }); }
  // 하루 공연 이름 목록 (같은 날 공연이 둘이면 배열). 없으면 ["공연명"].
  function liveNameList(mo, d) {
    var n = D.liveNames[mo + "/" + d];
    var arr = Array.isArray(n) ? n : (n != null ? [n] : []);
    // "null"은 12/13 공연의 실제 이름이라 빼지 않는다.
    arr = arr.filter(function (x) { return typeof x === "string" && x !== ""; });
    return arr.length ? arr : ["공연명"];
  }
  // 후기 맨 윗줄에 쓰는 「이름」 (둘이면 「이름1」 「이름2」)
  function liveNameQuoted(mo, d) {
    return liveNameList(mo, d).map(function (x) { return "「" + x + "」"; }).join(" ");
  }
  // 세트리스트 양식 i번째: 그 공연 이름 (이름이 공연 수보다 적으면 첫 이름)
  function liveNameAt(mo, d, i) {
    var arr = liveNameList(mo, d);
    return arr[i] != null ? arr[i] : arr[0];
  }
  function fmtLiveDate(y, mo, d, w) { return String(y).slice(-2) + "/" + mo + "/" + d + "(" + w + ")"; }
  function evLabel(e) {
    if (e[0] === "live") return "solanin live";
    var s0 = e[1].replace("그룹연습", "solanin 연습").replace("그룹 연습", "solanin 연습");
    if (e[0] === "unit") {
      var ur = /^(\d{1,2}:\d{2}(?:~(?:\d{1,2}:\d{2})?)?|시간 미정)\s+(.*)$/.exec(s0);
      if (ur) {
        var name = ur[2];
        if (name && !/생탄 연습/.test(name)) name += " 생탄 연습";
        return ur[1] + " " + name;
      }
      if (s0 && !/생탄 연습/.test(s0)) return s0 + " 생탄 연습";
    }
    return s0;
  }
  function isLive(e) { return e[0] === "live"; }
  function isKindHidden(kind) { return !!legendHidden[kind]; }
  function toggleKind(kind) {
    if (legendHidden[kind]) delete legendHidden[kind]; else legendHidden[kind] = true;
    save(KEY_LEGEND, legendHidden);
  }

  function emptyDay(key, d) {
    var p = monthParts(key);
    return { d: d, w: WD[new Date(p[0], p[1] - 1, d).getDay()], fixed: [], short: "", plan: "", tip: "", star: 0 };
  }
  function getDay(m, d) {
    return m.days.find(function (x) { return x.d === d; }) || emptyDay(m.key, d);
  }
  function defaultDay(m) {
    var now = new Date();
    var p = monthParts(m.key);
    if (now.getFullYear() === p[0] && now.getMonth() + 1 === p[1]) return now.getDate();
    return m.days[0] ? m.days[0].d : 1;
  }
  function defaultMonthKey() {
    var now = new Date();
    var mo = now.getMonth() + 1;
    var key = now.getFullYear() + "-" + (mo < 10 ? "0" : "") + mo;
    if (D.months.some(function (m) { return m.key === key; })) return key;
    var sorted = D.months.slice().sort(function (a, b) { return a.key.localeCompare(b.key); });
    var past = sorted.filter(function (m) { return m.key <= key; });
    return past.length ? past[past.length - 1].key : sorted[0].key;
  }

  function nextLiveAfter(monthKey, dayNum) {
    var chrono = D.months.slice().sort(function (a, b) { return a.key.localeCompare(b.key); });
    for (var i = 0; i < chrono.length; i++) {
      var m = chrono[i];
      if (m.key < monthKey) continue;
      var p = monthParts(m.key);
      for (var j = 0; j < m.days.length; j++) {
        var day = m.days[j];
        if (m.key === monthKey && day.d <= dayNum) continue;
        if (day.fixed.some(isLive)) return { y: p[0], mo: p[1], d: day.d, w: day.w, name: liveNameQuoted(p[1], day.d) };
      }
    }
    return null;
  }

  function reviewTemplates(m, day) {
    var lives = day.fixed.filter(isLive);
    if (!lives.length) return [];
    var p = monthParts(m.key);
    var nxt = nextLiveAfter(m.key, day.d);
    var nextLine = nxt ? "Next Live ➔ " + fmtLiveDate(nxt.y, nxt.mo, nxt.d, nxt.w) + " " + nxt.name : "";
    return lives.map(function (_, j) {
      var head = fmtLiveDate(p[0], p[1], day.d, day.w) + " 「" + liveNameAt(p[1], day.d, j) + "」";
      return head + "\n\n후기 내용\n" + (nextLine ? "\n" + nextLine : "");
    });
  }

  function reviewDateKey(m, day) {
    var p = monthParts(m.key);
    var d = day.d < 10 ? "0" + day.d : String(day.d);
    return p[0] + "-" + (p[1] < 10 ? "0" + p[1] : String(p[1])) + "-" + d;
  }

  function reviewPost(m, day) {
    var p = monthParts(m.key);
    var head = fmtLiveDate(p[0], p[1], day.d, day.w) + " " + liveNameQuoted(p[1], day.d);
    var nxt = nextLiveAfter(m.key, day.d);
    var nextLine = nxt ? "Next Live ➔ " + fmtLiveDate(nxt.y, nxt.mo, nxt.d, nxt.w) + " " + nxt.name : "";
    var mid = reviews[reviewDateKey(m, day)] || "";
    var parts = [head];
    if (mid) parts.push(mid);
    if (nextLine) parts.push(nextLine);
    return parts.join("\n\n");
  }

  function renderReviewEditor(m, day) {
    var wrap = el("div", "review-ed");
    wrap.appendChild(el("p", "label", "후기"));
    var ta = document.createElement("textarea");
    ta.className = "review-ta";
    ta.setAttribute("aria-label", "후기");
    ta.placeholder = "후기를 적어 주세요";
    ta.rows = 6;
    ta.value = reviews[reviewDateKey(m, day)] || "";
    var pre = el("pre");
    function paint() {
      pre.textContent = reviewPost(m, day);
    }
    ta.addEventListener("input", function () {
      var key = reviewDateKey(m, day);
      var v = ta.value;
      if (v) reviews[key] = v; else delete reviews[key];
      save(KEY_REVIEWS, reviews);
      paint();
    });
    wrap.appendChild(ta);
    var box = el("div", "code");
    paint();
    var b = el("button", "copy-btn", "복사");
    b.type = "button";
    b.addEventListener("click", function () { copyText(reviewPost(m, day), b); });
    box.appendChild(pre);
    box.appendChild(b);
    wrap.appendChild(box);
    return wrap;
  }

  function checklistItems(day) {
    var items = [
      { id: "poster", label: "공식 계정 포스터 업로드", cat: "work" },
      { id: "dm", label: "공식 DM 확인", cat: "work" },
      { id: "wash", label: "씻기", cat: "me" },
      { id: "clean", label: "집 정돈 확인하고 청소하기", cat: "me" },
      { id: "home", label: "홈트 30분", cat: "me" },
    ];
    if (day.w === "월") items.push({ id: "nail", label: "네일 관리", cat: "me" });
    if (day.w === "수" || day.w === "토") items.push({ id: "care", label: "관리의 날(헤어팩, 바디 스크럽)", cat: "me" });
    var lives = day.fixed.filter(isLive);
    order(day.fixed).forEach(function (e, i) {
      if (e[0] === "live") return;
      items.push({ id: (e[2] && e[2].ck) ? e[2].ck : "ev-" + i + "-" + e[0] + "-" + e[1], label: evLabel(e), cat: (e[0] === "me" || e[0] === "appt") ? "me" : e[0] === "study" ? "study" : "work" });
    });
    if (lives.length) {
      items.push({ id: "review", label: "공연 후기 올리기", cat: "work" });
      items.push({ id: "pay-member", label: "멤버 정산", cat: "work" });
      items.push({ id: "pay-staff", label: "스태프 정산", cat: "work" });
      items.push({ id: "sheet", label: "수익·지출 시트 정리", cat: "work" });
    }
    if (day.extra) {
      day.extra.forEach(function (label) {
        items.push({ id: "extra-" + label, label: label, cat: "work" });
      });
    }
    if (day.short) items.push({ id: "short-" + day.short, label: day.short, cat: "study" });
    return items;
  }

  // ---------- 복사 ----------
  function copyText(text, btn) {
    function done() {
      btn.textContent = "복사됨";
      btn.classList.add("done");
      setTimeout(function () { btn.textContent = "복사"; btn.classList.remove("done"); }, 1400);
    }
    function legacy() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    // 아이폰에서도 확실히 되도록 예전 방식을 먼저 쓰고, 안 되면 클립보드 API 사용
    if (legacy()) { done(); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { btn.textContent = "복사 실패"; });
    } else {
      btn.textContent = "복사 실패";
    }
  }
  function codeBlock(text) {
    var wrap = el("div", "code");
    var pre = el("pre", null, text);
    var b = el("button", "copy-btn", "복사");
    b.type = "button";
    b.addEventListener("click", function () { copyText(text, b); });
    wrap.appendChild(pre);
    wrap.appendChild(b);
    return wrap;
  }

  // ---------- 「終わり」 D-day ----------
  function renderDday() {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var end = new Date(D.endDate.y, D.endDate.mo - 1, D.endDate.d).getTime();
    var days = Math.round((end - start) / 86400000);
    var count = days > 0 ? "D-" + days : days === 0 ? "D-Day" : "D+" + (-days);
    document.getElementById("dday").textContent = "「終わり」 " + count;
  }

  // ---------- 달력 ----------
  function chip(kind, text) {
    var c = el("div", "chip" + (isKindHidden(kind) ? " blur" : ""));
    c.style.background = COLORS[kind].bg;
    c.style.color = COLORS[kind].fg;
    if (COLORS[kind].border) c.style.border = "1px solid " + COLORS[kind].border;
    var r = /^(\d{1,2}:\d{2}(?:~(?:\d{1,2}:\d{2})?)?|시간 미정)\s+(.*)$/.exec(text);
    if (r) {
      var inner = el("div");
      inner.appendChild(el("div", null, r[2]));
      inner.appendChild(el("div", "chip-time", r[1]));
      c.appendChild(inner);
    } else {
      c.textContent = text;
    }
    return c;
  }

  function renderCalendar(m, selected, onSelect) {
    var box = el("div");
    box.style.width = "100%";
    var legend = el("div", "legend");
    Object.keys(COLORS).forEach(function (k) {
      var hid = isKindHidden(k);
      var it = el("div", "legend-item" + (hid ? " hid" : ""));
      it.setAttribute("role", "button");
      it.setAttribute("aria-pressed", hid ? "true" : "false");
      it.setAttribute("aria-label", COLORS[k].name + (hid ? " 가림" : ""));
      var sw = el("span", "legend-swatch");
      sw.style.background = COLORS[k].bg;
      if (COLORS[k].border) sw.style.borderColor = COLORS[k].border;
      it.appendChild(sw);
      it.appendChild(document.createTextNode(COLORS[k].name));
      it.addEventListener("click", function () { toggleKind(k); rerender(m.key); });
      legend.appendChild(it);
    });
    box.appendChild(legend);

    var p = monthParts(m.key);
    var first = new Date(p[0], p[1] - 1, 1).getDay();
    var last = new Date(p[0], p[1], 0).getDate();
    var cells = [];
    for (var i = 0; i < first; i++) cells.push(null);
    for (var d = 1; d <= last; d++) cells.push(getDay(m, d));
    while (cells.length % 7 !== 0) cells.push(null);

    var grid = el("div", "cal");
    WD.forEach(function (w, i) {
      grid.appendChild(el("div", "cal-wd" + (i === 0 ? " sun" : i === 6 ? " sat" : ""), w));
    });
    cells.forEach(function (c, i) {
      var col = i % 7;
      var cell = el("div", "cal-cell" + (col === 6 ? " last-col" : "") + (c ? " has-day" : "") + (c && c.d === selected ? " selected" : ""));
      if (c) {
        cell.setAttribute("role", "button");
        cell.setAttribute("aria-label", p[1] + "월 " + c.d + "일 (" + c.w + ")");
        cell.dataset.day = String(c.d);
        cell.addEventListener("click", function () { onSelect(c.d); });
        var inner = el("div");
        var num = el("div", "cal-num" + (col === 0 ? " sun" : col === 6 ? " sat" : ""));
        num.appendChild(el("span", null, String(c.d)));
        inner.appendChild(num);
        order(c.fixed).forEach(function (e) {
          inner.appendChild(chip(e[0], evLabel(e)));
        });
        if (c.zhAuto) inner.appendChild(chip("study", "중국어 공부"));
        if (c.short) inner.appendChild(chip("study", c.short));
        cell.appendChild(inner);
      }
      grid.appendChild(cell);
    });
    box.appendChild(grid);
    return box;
  }

  // ---------- 체크리스트 ----------
  var CHECK_SVG = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.2 L5 9 L10 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function tickItem(key, label) {
    var row = el("div", "tick");
    row.setAttribute("role", "checkbox");
    row.tabIndex = 0;
    var box = el("span", "box");
    var lbl = el("span", "lbl", label);
    row.appendChild(box);
    row.appendChild(lbl);
    function paint() {
      var on = !!checks[key];
      row.classList.toggle("checked", on);
      row.setAttribute("aria-checked", on ? "true" : "false");
      box.innerHTML = on ? CHECK_SVG : "";
    }
    function toggle() {
      checks[key] = !checks[key];
      if (!checks[key]) delete checks[key];
      save(KEY_CHECKS, checks);
      paint();
    }
    row.addEventListener("click", toggle);
    row.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
    paint();
    return row;
  }

  function renderChecklist(m, day) {
    var mo = monthParts(m.key)[1];
    var wrap = el("div", "checklist");
    wrap.appendChild(el("div", "cl-date", mo + "월 " + day.d + "일 (" + day.w + ")"));
    var items = checklistItems(day);
    [["work", "업무"], ["me", "개인"], ["study", "자기계발"]].forEach(function (pair) {
      var cat = pair[0];
      var group = items.filter(function (it) { return it.cat === cat; });
      var done = group.filter(function (it) { return !!checks[m.key + "-" + day.d + ":" + it.id]; }).length;
      var open = !clFold[cat];
      var g = el("div", "cl-group");
      var head = el("button", "cl-title");
      head.type = "button";
      head.setAttribute("aria-expanded", open ? "true" : "false");
      head.appendChild(el("span", "cl-caret", open ? "▾" : "▸"));
      head.appendChild(document.createTextNode(pair[1] + " " + done + "/" + group.length));
      head.addEventListener("click", function () {
        if (clFold[cat]) delete clFold[cat]; else clFold[cat] = true;
        save(KEY_CL_FOLD, clFold);
        rerender(m.key);
      });
      g.appendChild(head);
      if (open) {
        group.forEach(function (it) {
          g.appendChild(tickItem(m.key + "-" + day.d + ":" + it.id, it.label));
        });
      }
      wrap.appendChild(g);
    });
    return wrap;
  }

  // ---------- 세트리스트 ----------
  function renderSetlist(storeKey, head) {
    var wrap = el("div", "setlist");
    var list = Array.isArray(setlists[storeKey]) ? setlists[storeKey].slice() : [];
    var outSlot = el("div");
    var pills = [];

    function commit() {
      if (list.length) setlists[storeKey] = list.slice(); else delete setlists[storeKey];
      save(KEY_SETLISTS, setlists);
      paint();
    }
    function paint() {
      pills.forEach(function (p) { p.btn.classList.toggle("on", list.indexOf(p.song) !== -1); });
      var out = head + "\n\n" + list.map(function (s, i) { return (i + 1) + ". " + s; }).join("\n") + (list.length ? "\n\n" : "") + "#solanin_setlist";
      outSlot.innerHTML = "";
      outSlot.appendChild(codeBlock(out));
    }
    function pill(label, onClick) {
      var b = el("button", "pill", label);
      b.type = "button";
      b.addEventListener("click", onClick);
      return b;
    }

    [["오리지널곡", D.originals], ["커버곡", D.covers]].forEach(function (grp) {
      var g = el("div", "set-group");
      g.appendChild(el("div", "set-title", grp[0]));
      var row = el("div", "btns");
      grp[1].forEach(function (song) {
        var b = pill(song, function () {
          var idx = list.indexOf(song);
          if (idx !== -1) list = list.filter(function (x) { return x !== song; }); else list.push(song);
          commit();
        });
        pills.push({ song: song, btn: b });
        row.appendChild(b);
      });
      g.appendChild(row);
      wrap.appendChild(g);
    });
    var actions = el("div", "set-actions");
    actions.appendChild(pill("하나 지우기", function () { list = list.slice(0, -1); commit(); }));
    actions.appendChild(pill("처음부터", function () { list = []; commit(); }));
    wrap.appendChild(actions);
    wrap.appendChild(outSlot);
    paint();
    return wrap;
  }

  // ---------- 주별 계획 ----------
  function renderWeekTable(rows) {
    var wrap = el("div", "week-wrap");
    var t = el("table", "week");
    var thead = el("thead");
    var hr = el("tr");
    var h1 = el("th", null, "날짜"); h1.style.width = "22%";
    var h2 = el("th", null, "고정 일정"); h2.style.width = "34%";
    var h3 = el("th", null, "할 일");
    hr.appendChild(h1); hr.appendChild(h2); hr.appendChild(h3);
    thead.appendChild(hr);
    t.appendChild(thead);
    var tb = el("tbody");
    rows.forEach(function (r) {
      var tr = el("tr");
      tr.appendChild(el("td", null, r[0]));
      var td = el("td");
      r[1].forEach(function (l) { td.appendChild(el("div", "fx", l)); });
      tr.appendChild(td);
      tr.appendChild(el("td", null, r[2]));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    wrap.appendChild(t);
    return wrap;
  }

  // ---------- 일정 편집 (직접 추가·삭제, 이 기기에 저장) ----------
  var KEY_EDITS = "wyn.edits.v1";
  var BASE_MONTHS = D.months;
  var BASE_LIVE_NAMES = D.liveNames || {};
  var UNIT_MEMBERS = ["리코", "리유", "제로"];
  var UNIT_ALIAS = { "룡": "리유", "룡생": "리유", "큐피": "리유" };
  var CAT_ORDER = ["group", "unit", "appt", "me", "study", "live"];
  var CAT_LABEL = { live: "solanin live (공식 캘린더에서 오는 게 기본)" };
  var viewMode = "cal";

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function dateKeyOf(mk, d) { return mk + "-" + pad2(d); }
  function copyObj(o) { var r = {}; for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; } return r; }

  function normEdits(o) {
    var r = { added: [], hidden: [] };
    if (o && Array.isArray(o.added)) {
      o.added.forEach(function (a) {
        if (a && typeof a.name === "string" && a.id && /^\d{4}-\d{2}-\d{2}$/.test(String(a.date)) && COLORS[a.cat]) {
          r.added.push({ id: String(a.id), date: String(a.date), cat: a.cat, time: typeof a.time === "string" ? a.time : "", name: a.name });
        }
      });
    }
    if (o && Array.isArray(o.hidden)) {
      o.hidden.forEach(function (h) { if (typeof h === "string" && r.hidden.indexOf(h) < 0) r.hidden.push(h); });
    }
    return r;
  }
  var edits = normEdits(load(KEY_EDITS));
  function saveEdits() { save(KEY_EDITS, edits); }

  // 추가 일정을 화면용 글자로 (data.js와 같은 "HH:MM~HH:MM 이름" 모양)
  function composeText(a) {
    if (a.cat === "live") return a.name || "solanin live";
    if (a.time) return a.time + " " + a.name;
    if (a.cat === "group" || a.cat === "unit") return "시간 미정 " + a.name;
    return a.name;
  }
  function parseText(text) {
    var r = /^(\d{1,2}:\d{2})(?:~(\d{1,2}:\d{2})?)?\s+(.*)$/.exec(text);
    if (r) return { start: r[1], end: r[2] || "", name: r[3] };
    var u = /^시간 미정\s+(.*)$/.exec(text);
    if (u) return { start: "", end: "", name: u[1] };
    return { start: "", end: "", name: text };
  }
  function padTime(t) { var r = /^(\d{1,2}):(\d{2})$/.exec(t); return r ? pad2(parseInt(r[1], 10)) + ":" + r[2] : t; }

  // data.js 원본 + 직접 추가/삭제를 합쳐서 D.months를 새로 만든다. 원본은 건드리지 않아.
  function applyEdits() {
    var hid = {};
    edits.hidden.forEach(function (h) { hid[h] = 1; });
    var added = {};
    edits.added.forEach(function (a) { (added[a.date] = added[a.date] || []).push(a); });
    var liveNames = copyObj(BASE_LIVE_NAMES);

    function mergeDay(mk, day) {
      var dk = dateKeyOf(mk, day.d);
      var dc = copyObj(day);
      dc.fixed = [];
      order(day.fixed).forEach(function (e, i) {
        var id = dk + "|" + e[0] + "|" + e[1];
        if (hid[id]) return;
        dc.fixed.push([e[0], e[1], { id: id, base: true, ck: "ev-" + i + "-" + e[0] + "-" + e[1] }]);
      });
      if (day.short && hid[dk + "|short|" + day.short]) dc.short = "";
      dc.zhAuto = /중국어/.test(day.plan || "") && !/중국어/.test(day.short || "") && !hid[dk + "|auto|중국어"];
      (added[dk] || []).forEach(function (a) {
        dc.fixed.push([a.cat, composeText(a), { id: a.id, base: false, ck: "ev-u" + a.id, a: a }]);
        if (a.cat === "live" && a.name) liveNames[monthParts(mk)[1] + "/" + day.d] = a.name;
      });
      return dc;
    }

    var byKey = {};
    var months = BASE_MONTHS.map(function (m) {
      var mc = copyObj(m);
      mc.days = m.days.map(function (day) { return mergeDay(m.key, day); });
      byKey[m.key] = mc;
      return mc;
    });
    Object.keys(added).forEach(function (dk) {
      var mk = dk.slice(0, 7), d = parseInt(dk.slice(8), 10);
      var mc = byKey[mk];
      if (!mc || mc.days.some(function (x) { return x.d === d; })) return;
      mc.days.push(mergeDay(mk, emptyDay(mk, d)));
    });
    months.forEach(function (mc) { mc.days.sort(function (a, b) { return a.d - b.d; }); });
    D.months = months;
    D.liveNames = liveNames;
  }
  applyEdits();

  function monthByKey(key) { return D.months.find(function (x) { return x.key === key; }); }
  function dateRange() {
    var ks = D.months.map(function (m) { return m.key; }).sort();
    var first = ks[0], last = ks[ks.length - 1];
    var lp = monthParts(last);
    return { min: first + "-01", max: last + "-" + pad2(new Date(lp[0], lp[1], 0).getDate()) };
  }

  // 그날의 항목을 목록용으로 풀어 준다 (원본 + 추가 모두)
  function dayEntries(m, day) {
    var dk = dateKeyOf(m.key, day.d);
    var out = [];
    order(day.fixed).forEach(function (e) {
      var meta = e[2] || {};
      out.push({ id: meta.id, base: !!meta.base, cat: e[0], text: e[1], label: evLabel(e), added: meta.a || null, editable: e[0] !== "live" || !meta.base });
    });
    if (day.short) out.push({ id: dk + "|short|" + day.short, base: true, cat: "study", text: day.short, label: day.short, added: null, editable: true, short: true });
    if (day.zhAuto) out.push({ id: dk + "|auto|중국어", base: true, cat: "study", text: "중국어 공부", label: "중국어 공부", added: null, editable: false, auto: true });
    return out;
  }
  function labelParts(label) {
    var r = /^(\d{1,2}:\d{2}(?:~(?:\d{1,2}:\d{2})?)?|시간 미정)\s+(.*)$/.exec(label);
    return r ? { name: r[2], time: r[1] } : { name: label, time: "" };
  }

  // 겹침·빠듯한 간격 확인 (시간 범위가 있는 일정끼리, 30분 미만 간격)
  function rangeOf(label) {
    var r = /^(\d{1,2}):(\d{2})~(\d{1,2}):(\d{2})/.exec(label);
    if (!r) return null;
    return [parseInt(r[1], 10) * 60 + parseInt(r[2], 10), parseInt(r[3], 10) * 60 + parseInt(r[4], 10)];
  }
  function conflictNotes(m, day, newId) {
    var items = dayEntries(m, day).filter(function (x) { return x.cat !== "live" && rangeOf(x.label); });
    var me = items.filter(function (x) { return x.id === newId; })[0];
    if (!me) return [];
    var a = rangeOf(me.label), notes = [];
    items.forEach(function (o) {
      if (o === me) return;
      var b = rangeOf(o.label);
      if (a[0] < b[1] && b[0] < a[1]) notes.push("겹쳐: " + o.label);
      else {
        var gap = a[0] >= b[1] ? a[0] - b[1] : b[0] - a[1];
        if (gap < 30) notes.push("간격 " + gap + "분으로 빠듯해: " + o.label);
      }
    });
    return notes;
  }

  var edState = { date: "", cat: "group", member: "리코", free: "", name: "", start: "", end: "", scope: "day", editing: null, undo: null, msg: "" };

  function edDefaultDate() {
    var rg = dateRange();
    var sel = selDay[monthSel] != null ? selDay[monthSel] : null;
    if (sel != null && monthByKey(monthSel)) return dateKeyOf(monthSel, sel);
    var now = new Date();
    var t = now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
    return (t >= rg.min && t <= rg.max) ? t : rg.min;
  }

  function edSnapshot() { return JSON.stringify(edits); }
  function edRestore(snap) { edits = normEdits(JSON.parse(snap)); saveEdits(); applyEdits(); }

  function renderEditor() {
    var rg = dateRange();
    if (!edState.date || edState.date < rg.min || edState.date > rg.max) edState.date = edDefaultDate();

    var wrap = el("div", "ed");
    function field(labelText, node) {
      var f = el("label", "ed-field");
      f.appendChild(el("span", "ed-lbl", labelText));
      f.appendChild(node);
      return f;
    }
    function btn(text, cls, fn) {
      var b = el("button", cls, text);
      b.type = "button";
      b.addEventListener("click", fn);
      return b;
    }

    // ----- 폼 -----
    var form = el("section", "sub ed-form");
    var title = el("h3", null, "일정 추가");
    form.appendChild(title);

    var dateIn = document.createElement("input");
    dateIn.type = "date"; dateIn.min = rg.min; dateIn.max = rg.max; dateIn.value = edState.date;
    dateIn.setAttribute("aria-label", "날짜");
    form.appendChild(field("날짜", dateIn));

    var catSel = document.createElement("select");
    catSel.setAttribute("aria-label", "종류");
    CAT_ORDER.forEach(function (k) {
      var o = document.createElement("option");
      o.value = k; o.textContent = CAT_LABEL[k] || COLORS[k].name;
      catSel.appendChild(o);
    });
    catSel.value = edState.cat;
    form.appendChild(field("종류", catSel));

    var memberSel = document.createElement("select");
    memberSel.setAttribute("aria-label", "멤버");
    UNIT_MEMBERS.concat(["직접 입력"]).forEach(function (n) {
      var o = document.createElement("option");
      o.value = n; o.textContent = n;
      memberSel.appendChild(o);
    });
    memberSel.value = edState.member;
    var memberField = field("멤버", memberSel);
    form.appendChild(memberField);

    var freeIn = document.createElement("input");
    freeIn.type = "text"; freeIn.placeholder = "이름 (뒤에 생탄 연습은 알아서 붙여 줄게)"; freeIn.value = edState.free;
    freeIn.setAttribute("aria-label", "유닛 이름");
    var freeField = field("이름", freeIn);
    form.appendChild(freeField);

    var nameIn = document.createElement("input");
    nameIn.type = "text"; nameIn.value = edState.name;
    nameIn.setAttribute("aria-label", "이름");
    var nameField = field("이름", nameIn);
    var nameLbl = nameField.firstChild;
    form.appendChild(nameField);

    var timeRow = el("div", "ed-times");
    var startIn = document.createElement("input");
    startIn.type = "time"; startIn.value = edState.start; startIn.setAttribute("aria-label", "시작 시간");
    var endIn = document.createElement("input");
    endIn.type = "time"; endIn.value = edState.end; endIn.setAttribute("aria-label", "끝나는 시간");
    timeRow.appendChild(field("시작 (선택)", startIn));
    timeRow.appendChild(field("끝 (선택)", endIn));
    form.appendChild(timeRow);
    var timeHint = el("p", "ed-hint");
    form.appendChild(timeHint);

    var prevWrap = el("div", "ed-prev-wrap");
    prevWrap.appendChild(el("span", "ed-lbl", "달력에서는 이렇게 보여"));
    var prevCell = el("div", "ed-prev");
    prevWrap.appendChild(prevCell);
    form.appendChild(prevWrap);

    var actions = el("div", "ed-actions");
    var addBtn = btn("추가", "ed-btn primary", doSubmit);
    var cancelBtn = btn("취소", "ed-btn", cancelEdit);
    actions.appendChild(addBtn);
    actions.appendChild(cancelBtn);
    form.appendChild(actions);
    var msgEl = el("p", "ed-msg");
    msgEl.setAttribute("role", "status");
    form.appendChild(msgEl);
    wrap.appendChild(form);

    function readForm() {
      var cat = edState.cat;
      var start = startIn.value, end = endIn.value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(edState.date) || edState.date < rg.min || edState.date > rg.max || !monthByKey(edState.date.slice(0, 7))) {
        return { err: "날짜를 달력에 있는 달 안에서 골라 줘." };
      }
      if (end && !start) return { err: "끝나는 시간만 있으면 안 돼. 시작 시간도 넣어 줘." };
      if (start && end && end <= start) return { err: "끝나는 시간이 시작보다 빨라. 다시 확인해 줘." };
      var name;
      if (cat === "unit") {
        name = edState.member === "직접 입력" ? freeIn.value.trim() : edState.member;
        name = name.replace(/\s*생탄\s*연습\s*$/, "").trim();
        if (UNIT_ALIAS[name]) name = UNIT_ALIAS[name];
        if (!name) return { err: "유닛 이름을 넣어 줘." };
      } else if (cat === "group") {
        name = nameIn.value.trim() || "solanin 연습";
      } else if (cat === "live") {
        name = nameIn.value.trim();
      } else {
        name = nameIn.value.trim();
        if (!name) return { err: "이름을 넣어 줘." };
      }
      var time = "";
      if (cat !== "live" && start) time = padTime(start) + (end ? "~" + padTime(end) : "");
      return { cat: cat, name: name, time: time };
    }

    function paintForm() {
      var cat = edState.cat;
      memberField.style.display = cat === "unit" ? "" : "none";
      freeField.style.display = (cat === "unit" && edState.member === "직접 입력") ? "" : "none";
      nameField.style.display = cat === "unit" ? "none" : "";
      timeRow.style.display = cat === "live" ? "none" : "";
      nameLbl.textContent = cat === "live" ? "공연명 (선택)" : cat === "group" ? "이름 (비우면 solanin 연습)" : "이름";
      nameIn.placeholder = cat === "live" ? "예: mugen stage vol.11" : cat === "group" ? "solanin 연습" : cat === "appt" ? "예: 라니" : cat === "me" ? "예: 병원" : "예: 인스타 콘셉트";
      timeHint.textContent = cat === "live" ? "" : (cat === "group" || cat === "unit") ? "시간을 비우면 \"시간 미정\"으로 나와." : "시간을 비우면 이름만 나와.";
      title.textContent = edState.editing ? "일정 수정" : "일정 추가";
      addBtn.textContent = edState.editing ? "저장" : "추가";
      cancelBtn.style.display = edState.editing ? "" : "none";
      msgEl.textContent = edState.msg || "";
      // 미리보기
      prevCell.innerHTML = "";
      var f = readForm();
      var a = f.err ? { cat: cat, name: "(이름)", time: "" } : f;
      var c = chip(a.cat, evLabel([a.cat, composeText(a)]));
      c.classList.remove("blur");
      prevCell.appendChild(c);
    }

    function setMsg(t) { edState.msg = t; msgEl.textContent = t; }

    dateIn.addEventListener("input", function () { edState.date = dateIn.value; paintList(); });
    dateIn.addEventListener("change", function () { edState.date = dateIn.value; paintList(); });
    catSel.addEventListener("change", function () { edState.cat = catSel.value; paintForm(); });
    memberSel.addEventListener("change", function () { edState.member = memberSel.value; paintForm(); });
    [freeIn, nameIn, startIn, endIn].forEach(function (inp) {
      inp.addEventListener("input", function () {
        edState.free = freeIn.value; edState.name = nameIn.value; edState.start = startIn.value; edState.end = endIn.value;
        paintForm();
      });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && inp.type === "text") { e.preventDefault(); doSubmit(); } });
    });

    function resetFields() {
      edState.name = ""; edState.free = ""; edState.start = ""; edState.end = "";
      nameIn.value = ""; freeIn.value = ""; startIn.value = ""; endIn.value = "";
    }
    function cancelEdit() {
      edState.editing = null; resetFields(); edState.msg = "";
      paintForm(); paintList();
    }

    function doSubmit() {
      var f = readForm();
      if (f.err) { setMsg(f.err); return; }
      var date = edState.date, mk = date.slice(0, 7);
      var before = edSnapshot();
      var newId;
      if (edState.editing) {
        var ed = edState.editing;
        if (ed.base) {
          if (edits.hidden.indexOf(ed.id) < 0) edits.hidden.push(ed.id);
          newId = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          edits.added.push({ id: newId, date: date, cat: f.cat, time: f.time, name: f.name });
        } else {
          newId = ed.id;
          edits.added.forEach(function (a) {
            if (a.id === ed.id) { a.date = date; a.cat = f.cat; a.time = f.time; a.name = f.name; }
          });
        }
      } else {
        newId = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        edits.added.push({ id: newId, date: date, cat: f.cat, time: f.time, name: f.name });
      }
      saveEdits();
      applyEdits();
      selDay[mk] = parseInt(date.slice(8), 10);
      var wasEditing = !!edState.editing;
      edState.editing = null;
      edState.undo = before;
      resetFields();
      var m = monthByKey(mk);
      var notes = m ? conflictNotes(m, getDay(m, parseInt(date.slice(8), 10)), newId) : [];
      var d = parseInt(date.slice(5, 7), 10) + "월 " + parseInt(date.slice(8), 10) + "일";
      edState.msg = d + " 일정을 " + (wasEditing ? "고쳤어." : "추가했어.") + (notes.length ? " 확인해 줘 → " + notes.join(", ") : "");
      paintForm(); paintList();
    }

    // ----- 목록 -----
    var listSec = el("section", "sub ed-list");
    listSec.appendChild(el("h3", null, "일정 목록"));
    var seg = el("div", "seg ed-seg");
    var segDay = btn("이 날", "", function () { edState.scope = "day"; paintList(); });
    var segMonth = btn("이 달 전체", "", function () { edState.scope = "month"; paintList(); });
    seg.appendChild(segDay); seg.appendChild(segMonth);
    listSec.appendChild(seg);
    var undoRow = el("div", "ed-undo");
    listSec.appendChild(undoRow);
    var listBody = el("div", "ed-items");
    listSec.appendChild(listBody);
    wrap.appendChild(listSec);

    function editItem(m, day, it) {
      edState.editing = { id: it.id, base: it.base };
      var p = parseText(it.text);
      edState.date = dateKeyOf(m.key, day.d);
      dateIn.value = edState.date;
      edState.cat = it.cat; catSel.value = it.cat;
      edState.start = p.start; startIn.value = p.start ? padTime(p.start) : "";
      edState.end = p.end; endIn.value = p.end ? padTime(p.end) : "";
      if (it.cat === "unit") {
        var nm = p.name.replace(/\s*생탄\s*연습\s*$/, "");
        if (UNIT_MEMBERS.indexOf(nm) >= 0) { edState.member = nm; edState.free = ""; freeIn.value = ""; }
        else { edState.member = "직접 입력"; edState.free = nm; freeIn.value = nm; }
        memberSel.value = edState.member;
        edState.name = ""; nameIn.value = "";
      } else if (it.cat === "live") {
        edState.name = it.added ? it.added.name : ""; nameIn.value = edState.name;
      } else {
        edState.name = p.name; nameIn.value = p.name;
      }
      edState.msg = "";
      paintForm(); paintList();
      try { form.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
    }

    function deleteItem(it) {
      var before = edSnapshot();
      if (it.base) { if (edits.hidden.indexOf(it.id) < 0) edits.hidden.push(it.id); }
      else edits.added = edits.added.filter(function (a) { return a.id !== it.id; });
      if (edState.editing && edState.editing.id === it.id) { edState.editing = null; resetFields(); }
      saveEdits(); applyEdits();
      edState.undo = before;
      edState.msg = "";
      paintForm(); paintList();
    }

    function itemRow(m, day, it) {
      var row = el("div", "ed-item");
      var c = el("div", "ed-chip");
      c.style.background = COLORS[it.cat].bg;
      c.style.color = COLORS[it.cat].fg;
      if (COLORS[it.cat].border) c.style.border = "1px solid " + COLORS[it.cat].border;
      var lp = labelParts(it.label);
      c.appendChild(el("div", "ed-chip-name", it.cat === "live" ? it.label : lp.name));
      if (lp.time && it.cat !== "live") c.appendChild(el("div", "ed-chip-time", lp.time));
      row.appendChild(c);
      var act = el("div", "ed-act");
      if (it.editable) {
        var eb = btn("수정", "ed-small", function () { editItem(m, day, it); });
        eb.setAttribute("aria-label", it.label + " 수정");
        act.appendChild(eb);
      }
      var db = btn("삭제", "ed-small del", function () { deleteItem(it); });
      db.setAttribute("aria-label", it.label + " 삭제");
      act.appendChild(db);
      row.appendChild(act);
      return row;
    }

    function paintList() {
      segDay.className = edState.scope === "day" ? "on" : "";
      segMonth.className = edState.scope === "month" ? "on" : "";
      undoRow.innerHTML = "";
      if (edState.undo) {
        undoRow.appendChild(btn("방금 한 변경 되돌리기", "ed-small", function () {
          edRestore(edState.undo); edState.undo = null; edState.editing = null; edState.msg = "되돌렸어.";
          paintForm(); paintList();
        }));
      }
      listBody.innerHTML = "";
      var mk = edState.date.slice(0, 7), m = monthByKey(mk);
      if (!m) { listBody.appendChild(el("p", "ed-empty", "날짜를 골라 줘.")); paintHidden(); return; }
      var d0 = parseInt(edState.date.slice(8), 10);
      var days = edState.scope === "day" ? [getDay(m, d0)] : m.days.slice();
      var any = false;
      days.forEach(function (day) {
        var its = dayEntries(m, day);
        if (!its.length) return;
        any = true;
        var g = el("div", "ed-group");
        g.appendChild(el("div", "ed-date", monthParts(mk)[1] + "월 " + day.d + "일 (" + day.w + ")"));
        its.forEach(function (it) { g.appendChild(itemRow(m, day, it)); });
        listBody.appendChild(g);
      });
      if (!any) listBody.appendChild(el("p", "ed-empty", edState.scope === "day" ? "이 날은 일정이 없어." : "이 달엔 일정이 없어."));
      paintHidden();
    }

    // ----- 지운 기본 일정 복원 -----
    var hidSec = el("section", "sub ed-hidden");
    var hidDet = el("details");
    var hidSum = el("summary");
    hidDet.appendChild(hidSum);
    var hidBody = el("div");
    hidDet.appendChild(hidBody);
    hidSec.appendChild(hidDet);
    wrap.appendChild(hidSec);
    function paintHidden() {
      hidSec.style.display = edits.hidden.length ? "" : "none";
      hidSum.textContent = "지운 기본 일정 " + edits.hidden.length + "개 (다시 살리기)";
      hidBody.innerHTML = "";
      edits.hidden.forEach(function (h) {
        var parts = h.split("|");
        var dk = parts[0], cat = parts[1], text = parts.slice(2).join("|");
        var row = el("div", "ed-hrow");
        var shown = cat === "auto" || cat === "short" ? text : evLabel([cat, text]);
        row.appendChild(el("span", "ed-htext", parseInt(dk.slice(5, 7), 10) + "/" + parseInt(dk.slice(8), 10) + " · " + shown));
        row.appendChild(btn("복원", "ed-small", function () {
          edits.hidden = edits.hidden.filter(function (x) { return x !== h; });
          saveEdits(); applyEdits(); edState.undo = null; edState.msg = "";
          paintForm(); paintList();
        }));
        hidBody.appendChild(row);
      });
    }

    // ----- 내보내기 / 가져오기 -----
    var bk = el("section", "sub ed-backup");
    bk.appendChild(el("h3", null, "백업"));
    bk.appendChild(el("p", "ed-hint", "추가·삭제한 내용은 이 기기 브라우저에만 저장돼. 다른 기기로 옮기거나 백업하려면 내보내기 → 다른 기기에서 붙여 넣고 가져오기."));
    var ta = document.createElement("textarea");
    ta.className = "ed-ta"; ta.rows = 4;
    ta.setAttribute("aria-label", "백업 내용");
    ta.placeholder = "내보낸 내용을 여기에 붙여 넣고 가져오기를 눌러 줘. (지금 편집 내용은 덮어써져)";
    bk.appendChild(ta);
    var bkAct = el("div", "ed-actions");
    var bkMsg = el("p", "ed-msg");
    bkMsg.setAttribute("role", "status");
    bkAct.appendChild(btn("내보내기", "ed-small", function () {
      ta.value = JSON.stringify({ app: "wyn-edits", v: 1, added: edits.added, hidden: edits.hidden });
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      bkMsg.textContent = ok ? "복사했어. 메모 같은 데 붙여 넣어 보관해 줘." : "아래 내용을 직접 복사해 줘.";
    }));
    bkAct.appendChild(btn("가져오기", "ed-small", function () {
      var raw = ta.value.trim();
      if (!raw) { bkMsg.textContent = "붙여 넣을 내용이 비어 있어."; return; }
      var obj;
      try { obj = JSON.parse(raw); } catch (e) { bkMsg.textContent = "내용을 읽을 수 없어. 내보내기로 만든 걸 그대로 붙여 넣어 줘."; return; }
      if (!obj || (!Array.isArray(obj.added) && !Array.isArray(obj.hidden))) { bkMsg.textContent = "일정 백업이 아닌 것 같아."; return; }
      var next = normEdits(obj);
      var before = edSnapshot();
      edits = next; saveEdits(); applyEdits();
      edState.undo = before; edState.editing = null;
      bkMsg.textContent = "가져왔어. 추가 " + next.added.length + "개, 삭제 " + next.hidden.length + "개.";
      paintForm(); paintList();
    }));
    bk.appendChild(bkAct);
    bk.appendChild(bkMsg);
    wrap.appendChild(bk);

    paintForm();
    paintList();
    return wrap;
  }

  // ---------- 한 달 섹션 ----------
  var monthSel = defaultMonthKey();

  function renderMonthNav() {
    var nav = el("div", "seg month-nav");
    nav.setAttribute("role", "tablist");
    var months = D.months.slice().sort(function (a, b) { return a.key.localeCompare(b.key); });
    months.forEach(function (m) {
      var b = el("button", m.key === monthSel ? "on" : "", m.label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", m.key === monthSel ? "true" : "false");
      b.addEventListener("click", function () { viewMode = "cal"; monthSel = m.key; renderAll(); });
      nav.appendChild(b);
    });
    var eb = el("button", viewMode === "edit" ? "on" : "", "일정 편집");
    eb.type = "button";
    eb.setAttribute("role", "tab");
    eb.setAttribute("aria-selected", viewMode === "edit" ? "true" : "false");
    eb.addEventListener("click", function () { viewMode = "edit"; renderAll(); });
    nav.appendChild(eb);
    return nav;
  }

  function renderMonth(m) {
    var det = el("div", "month");
    det.dataset.key = m.key;
    det.appendChild(el("h2", "month-title", m.label));

    var selected = selDay[m.key] != null ? selDay[m.key] : defaultDay(m);
    var day = getDay(m, selected);
    var templates = reviewTemplates(m, day);

    // 달력 + 그날 체크리스트
    var s1 = el("section", "sub");
    s1.appendChild(renderCalendar(m, day.d, function (d) { selDay[m.key] = d; rerender(m.key); }));
    s1.appendChild(renderChecklist(m, day));
    if (templates.length) {
      s1.appendChild(renderReviewEditor(m, day));
      s1.appendChild(el("p", "label", "세트리스트 양식"));
      templates.forEach(function (s, j) {
        s1.appendChild(renderSetlist(m.key + "-" + day.d + "-set-" + j, s.split("\n")[0]));
      });
    }
    det.appendChild(s1);

    // 주별 계획
    var sel = weekSel[m.key] != null ? weekSel[m.key] : m.weeks[0].value;
    var wk = m.weeks.find(function (x) { return x.value === sel; }) || m.weeks[0];
    var s2 = el("section", "sub");
    s2.appendChild(el("h3", null, "주별 계획"));
    var seg = el("div", "seg");
    seg.setAttribute("role", "tablist");
    m.weeks.forEach(function (w) {
      var b = el("button", w.value === wk.value ? "on" : "", w.label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", w.value === wk.value ? "true" : "false");
      b.addEventListener("click", function () { weekSel[m.key] = w.value; rerender(m.key); });
      seg.appendChild(b);
    });
    s2.appendChild(seg);
    var co = el("div", "callout");
    co.appendChild(el("b", null, "이번 주 목표"));
    co.appendChild(document.createTextNode(wk.goal));
    s2.appendChild(co);
    var rows = m.days.filter(function (x) { return x.d >= wk.from && x.d <= wk.to; }).map(function (x) {
      return [x.d + "일 (" + x.w + ")", x.fixed.length ? order(x.fixed).map(evLabel) : ["비어 있음"], x.plan];
    });
    s2.appendChild(renderWeekTable(rows));
    // 매일 할 일
    var s3 = el("section", "sub");
    s3.appendChild(el("h3", null, "매일 할 일"));
    m.note.split("\n").forEach(function (l) { s3.appendChild(el("p", "text", l)); });
    det.appendChild(s3);
    det.appendChild(s2);
    return det;
  }

  function rerender(key) {
    if (key) monthSel = key;
    var root = document.getElementById("months");
    var m = D.months.find(function (x) { return x.key === monthSel; }) || D.months[0];
    var old = root.querySelector(".month");
    var fresh = renderMonth(m);
    if (old) root.replaceChild(fresh, old); else root.appendChild(fresh);
  }

  function somedayTick(it) {
    var row = el("div", "tick");
    row.setAttribute("role", "checkbox");
    row.tabIndex = 0;
    var box = el("span", "box");
    var lbl = el("span", "lbl", it.label);
    row.appendChild(box);
    row.appendChild(lbl);
    function paint() {
      row.classList.toggle("checked", !!it.done);
      row.setAttribute("aria-checked", it.done ? "true" : "false");
      box.innerHTML = it.done ? CHECK_SVG : "";
    }
    function toggle() {
      it.done = !it.done;
      saveSomedayItems();
      renderSomeday();
    }
    row.addEventListener("click", toggle);
    row.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
    paint();
    return row;
  }

  function moveSomeday(id, dir) {
    var i = -1;
    for (var n = 0; n < somedayItems.length; n++) { if (somedayItems[n].id === id) { i = n; break; } }
    var j = i + dir;
    if (i < 0 || j < 0 || j >= somedayItems.length) return;
    var tmp = somedayItems[i];
    somedayItems[i] = somedayItems[j];
    somedayItems[j] = tmp;
    saveSomedayItems();
    renderSomeday();
  }

  function addSomeday() {
    var label = (somedayDraft || "").trim();
    if (!label) return;
    somedayItems.push({ id: "c" + Date.now() + "-" + Math.random().toString(36).slice(2, 6), label: label, done: false });
    somedayDraft = "";
    saveSomedayItems();
    renderSomeday();
    var inp = document.querySelector("#someday .someday-add input");
    if (inp) inp.focus();
  }

  function renderSomeday() {
    var host = document.getElementById("someday");
    if (!host) return;
    host.innerHTML = "";
    var memo = el("div", "someday-memo");
    var head = el("button", "someday-head");
    head.type = "button";
    head.setAttribute("aria-expanded", somedayOpen ? "true" : "false");
    var n = somedayItems.filter(function (x) { return !x.done; }).length;
    head.appendChild(el("span", "someday-caret", somedayOpen ? "▾" : "▸"));
    head.appendChild(document.createTextNode("언젠가 할 일 " + n));
    head.addEventListener("click", function () {
      somedayOpen = !somedayOpen;
      saveSomedayOpen();
      renderSomeday();
    });
    memo.appendChild(head);
    if (somedayOpen) {
      var body = el("div", "someday-body");
      somedayItems.forEach(function (it, idx) {
        var row = el("div", "someday-row");
        row.appendChild(somedayTick(it));
        var move = el("div", "someday-move");
        var up = el("button", null, "▲");
        up.type = "button";
        up.setAttribute("aria-label", it.label + " 위로");
        up.disabled = idx === 0;
        up.addEventListener("click", function (e) {
          e.stopPropagation();
          moveSomeday(it.id, -1);
        });
        var down = el("button", null, "▼");
        down.type = "button";
        down.setAttribute("aria-label", it.label + " 아래로");
        down.disabled = idx === somedayItems.length - 1;
        down.addEventListener("click", function (e) {
          e.stopPropagation();
          moveSomeday(it.id, 1);
        });
        move.appendChild(up);
        move.appendChild(down);
        row.appendChild(move);
        var del = el("button", "someday-del", "×");
        del.type = "button";
        del.setAttribute("aria-label", it.label + " 삭제");
        del.addEventListener("click", function (e) {
          e.stopPropagation();
          somedayItems = somedayItems.filter(function (x) { return x.id !== it.id; });
          saveSomedayItems();
          renderSomeday();
        });
        row.appendChild(del);
        body.appendChild(row);
      });
      var addRow = el("div", "someday-add");
      var input = document.createElement("input");
      input.type = "text";
      input.placeholder = "할 일 추가";
      input.value = somedayDraft;
      input.setAttribute("aria-label", "할 일 추가");
      input.addEventListener("input", function () { somedayDraft = input.value; });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); addSomeday(); }
      });
      var addBtn = el("button", null, "추가");
      addBtn.type = "button";
      addBtn.addEventListener("click", addSomeday);
      addRow.appendChild(input);
      addRow.appendChild(addBtn);
      body.appendChild(addRow);
      memo.appendChild(body);
    }
    host.appendChild(memo);
  }

  function renderAll() {
    var verEl = document.getElementById("app-ver");
    if (verEl) verEl.textContent = APP_VER;
    renderDday();
    renderSomeday();
    var root = document.getElementById("months");
    root.innerHTML = "";
    root.appendChild(renderMonthNav());
    if (viewMode === "edit") { root.appendChild(renderEditor()); return; }
    var m = D.months.find(function (x) { return x.key === monthSel; }) || D.months[0];
    root.appendChild(renderMonth(m));
  }

  renderAll();
  // 자정이 지나면 D-day와 오늘 날짜 갱신. 앱을 다시 열면 새 버전도 바로 받아 온다.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    renderDday();
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {});
    }
  });

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    var swRefreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (swRefreshing) return;
      swRefreshing = true;
      location.reload();
    });
    function registerSW() {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
        .then(function (r) { r.update(); })
        .catch(function () {});
    }
    if (document.readyState === "complete") registerSW();
    else window.addEventListener("load", registerSW);
  }
})();
