// wyn 일정 앱 화면 로직. 일정과 곡 목록은 data.js에서만 고치면 돼.
(function () {
  "use strict";
  var D = window.WYN_DATA;
  var APP_VER = "v28";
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
  function liveName(mo, d) { var n = D.liveNames[mo + "/" + d]; return n != null ? n : "공연명"; }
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
        if (day.fixed.some(isLive)) return { y: p[0], mo: p[1], d: day.d, w: day.w, name: liveName(p[1], day.d) };
      }
    }
    return null;
  }

  function reviewTemplates(m, day) {
    var lives = day.fixed.filter(isLive);
    if (!lives.length) return [];
    var p = monthParts(m.key);
    var head = fmtLiveDate(p[0], p[1], day.d, day.w) + " 「" + liveName(p[1], day.d) + "」";
    var nxt = nextLiveAfter(m.key, day.d);
    var nextLine = nxt ? "Next Live ➔ " + fmtLiveDate(nxt.y, nxt.mo, nxt.d, nxt.w) + " 「" + nxt.name + "」" : "";
    var body = head + "\n\n후기 내용\n" + (nextLine ? "\n" + nextLine : "");
    return lives.map(function () { return body; });
  }

  function reviewDateKey(m, day) {
    var p = monthParts(m.key);
    var d = day.d < 10 ? "0" + day.d : String(day.d);
    return p[0] + "-" + (p[1] < 10 ? "0" + p[1] : String(p[1])) + "-" + d;
  }

  function reviewPost(m, day) {
    var p = monthParts(m.key);
    var head = fmtLiveDate(p[0], p[1], day.d, day.w) + " 「" + liveName(p[1], day.d) + "」";
    var nxt = nextLiveAfter(m.key, day.d);
    var nextLine = nxt ? "Next Live ➔ " + fmtLiveDate(nxt.y, nxt.mo, nxt.d, nxt.w) + " 「" + nxt.name + "」" : "";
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
      items.push({ id: "ev-" + i + "-" + e[0] + "-" + e[1], label: evLabel(e), cat: (e[0] === "me" || e[0] === "appt") ? "me" : "work" });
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
        if (/중국어/.test(c.plan) && !/중국어/.test(c.short)) inner.appendChild(chip("study", "중국어 공부"));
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
      b.addEventListener("click", function () { monthSel = m.key; renderAll(); });
      nav.appendChild(b);
    });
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
