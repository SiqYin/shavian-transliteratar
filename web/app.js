/* Shavian Transliteratar — browser UI.
 * Depends on window.SHAVIAN (engine.js + tables.js + data.js + lts.js), I18N, LANGDETECT. */
(function () {
  "use strict";
  var S = window.SHAVIAN, I18N = window.I18N, LANGDETECT = window.LANGDETECT;
  var M = window.MOTION;
  var t = function () { return I18N.t.apply(I18N, arguments); };

  // The demo text is tool input, so it stays English in every UI locale.
  var SAMPLE_EN = "I met John in New York last Friday. The quick brown fox jumps over 13 lazy dogs! Read this either in General American or in RP English.";

  var state = {
    dir: "fwd",
    variantPick: new Map(),   // folded word -> variant index
    selected: null            // { dir, index, key } of the inspected word
  };

  var $ = function (id) { return document.getElementById(id); };
  var inputEl = $("input"), outputEl = $("output"), ipaEl = $("ipaLine"),
      warnEl = $("warnLine"), limitEl = $("limitLine"),
      detailEl = $("detail"), detailBody = $("detailBody");

  /* Conversion cap: anything past MAX_WORDS is left untranslated. */
  var MAX_WORDS = 2000;
  var WORD_COUNT_RE = /[A-Za-z\u00C0-\u024F0-9\u{10450}-\u{1047F}]+(?:['\u2019\u2018-][A-Za-z\u00C0-\u024F0-9\u{10450}-\u{1047F}]+)*/gu;

  function countWords(text) {
    var m = text.match(WORD_COUNT_RE);
    return m ? m.length : 0;
  }

  function truncateToWords(text, max) {
    var re = new RegExp(WORD_COUNT_RE.source, "gu");
    var m, count = 0;
    while ((m = re.exec(text)) !== null) {
      count++;
      if (count === max) { return text.slice(0, m.index + m[0].length); }
    }
    return text;
  }

  /* Shared by both directions: cut overlong input and surface the cap. */
  function applyLimit(text) {
    var over = countWords(text) > MAX_WORDS;
    if (over) { limitEl.textContent = t("warnLimit"); }
    M.reveal(limitEl, over);
    return over ? truncateToWords(text, MAX_WORDS) : text;
  }

  function fwdOpts() {
    return {
      mode: document.querySelector('input[name="mode"]:checked').value,
      abbrev: $("optAbbrev").checked,
      namerDot: $("optNamer").checked,
      nameAtStart: $("optNameStart").checked,
      variants: state.variantPick
    };
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  function wordClass(dir, w) {
    if (dir === "fwd") {
      var cls = "w";
      if (w.proper) { cls += " name"; }
      if (w.status === "guess") { cls += " guess"; }
      if (w.status === "abbrev") { cls += " abbrev"; }
      if (w.status === "num") { cls += " num"; }
      if (w.status === "spell") { cls += " spell"; }
      return cls;
    }
    var c2 = "w";
    if (w.status === "guess" || w.complete === false) { c2 += " guess-flag"; }
    if (w.status === "mixed") { c2 += " latin"; }
    return c2;
  }

  var shownWords = [];

  /* Build DOM for res.segments; returns the list of clickable word buttons. */
  function renderSegments(res, dir, onSelect) {
    outputEl.innerHTML = "";
    var before = shownWords, fresh = 0;
    shownWords = [];
    var frag = document.createDocumentFragment();
    var buttons = [];
    var wordIndex = 0;
    var segs = res.segments || [];
    for (var i = 0; i < segs.length; i++) {
      var seg = segs[i];
      if (!seg.word) {
        if (seg.text) { frag.appendChild(document.createTextNode(seg.text)); }
        continue;
      }
      var w = seg.word;
      var btn = el("button", wordClass(dir, w), seg.text);
      btn.type = "button";
      btn.dataset.wi = String(wordIndex);
      if (dir === "rev" && w.status === "guess") { btn.title = t("bGuess"); }
      (function (b, word, wi) {
        b.addEventListener("click", function () { onSelect(b, word, wi); });
      })(btn, w, wordIndex);
      var sig = dir + "|" + seg.text;
      shownWords.push(sig);
      if (before[wordIndex] !== sig) {
        btn.classList.add("pop");
        btn.style.animationDelay = Math.min(fresh++ * 18, 420) + "ms";
        btn.addEventListener("animationend", function () { this.classList.remove("pop"); });
      }
      buttons.push(btn);
      wordIndex++;
      frag.appendChild(btn);
    }
    outputEl.appendChild(frag);
    return buttons;
  }

  function restoreSelection(dir) {
    var sel = state.selected;
    if (!sel || sel.dir !== dir) { return; }
    var btn = outputEl.querySelector('button.w[data-wi="' + sel.index + '"]');
    if (!btn) { clearDetail(); return; }
    btn.classList.add("sel");
    var res = state.lastRes;
    var word = res && res._wordButtons ? res._wordButtons[sel.index] : null;
    if (word) {
      if (dir === "fwd") { showForwardDetail(word); } else { showReverseDetail(word); }
    }
  }

  function clearDetail() {
    M.reveal(detailEl, false, 60);
    state.selected = null;
    var sel = outputEl.querySelector("button.w.sel");
    if (sel) { sel.classList.remove("sel"); }
    document.body.style.paddingBottom = "";
  }

  function openSheet(anchor) {
    M.reveal(detailEl, true, 60);
    detailEl.scrollTop = 0;
    M.animate(detailBody, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
      { duration: 320, easing: M.EASE });
    document.body.style.paddingBottom = detailEl.offsetHeight + 24 + "px";
    if (!anchor) { return; }
    var hidden = anchor.getBoundingClientRect().bottom - detailEl.offsetTop + 16;
    if (hidden > 0) { window.scrollBy({ top: hidden, behavior: "smooth" }); }
  }

  /* ------------------------------------------------------------- forward */
  function renderForward(opts) {
    var keepSelection = opts && opts.keepSelection;
    var text = inputEl.value;
    outputEl.innerHTML = "";
    if (!keepSelection) { clearDetail(); }
    if (!text.trim()) {
      M.reveal(ipaEl, false);
      M.reveal(warnEl, false);
      M.reveal(limitEl, false);
      shownWords = [];
      state.lastRes = null;
      return;
    }
    text = applyLimit(text);
    var res = S.textToShavian(text, fwdOpts());
    var wordRefs = [];
    // keep a lookup from word index to the word object for selection restore
    renderSegments(res, "fwd", function (btn, w, wi) {
      selectForward(btn, w, wi);
    });
    // index word objects in the same order as the buttons
    for (var si = 0; si < res.segments.length; si++) {
      if (res.segments[si].word) { wordRefs.push(res.segments[si].word); }
    }
    res._wordButtons = wordRefs;
    state.lastRes = res;

    if (res.ipa) { ipaEl.textContent = res.ipa; }
    M.reveal(ipaEl, !!res.ipa);

    M.reveal(warnEl, res.unknown.length > 0);
    if (res.unknown.length) {
      warnEl.innerHTML = "";
      warnEl.appendChild(document.createTextNode(t("warnOov")));
      res.unknown.forEach(function (w) { warnEl.appendChild(el("code", "", w)); });
    }
    if (keepSelection) { restoreSelection("fwd"); }
  }

  function selectForward(btn, w, wi) {
    var prev = outputEl.querySelector("button.w.sel");
    if (prev) { prev.classList.remove("sel"); }
    btn.classList.add("sel");
    state.selected = { dir: "fwd", index: wi };
    showForwardDetail(w);
    openSheet(btn);
  }

  function sourceName(word) {
    return fwdOpts().mode === "readlex" && S.readlexEntry(S.foldWord(word || "")) ? "ReadLex" : t("bDict");
  }

  function badgeFor(w) {
    if (w.status === "abbrev") { return ["abbrev", t("bAbbrev")]; }
    if (w.status === "num") { return ["num", t("bNum")]; }
    if (w.status === "spell") { return ["spell", t("bSpell")]; }
    if (w.status === "guess") { return ["guess", t("bGuess")]; }
    return ["dict", sourceName(w.src)];
  }

  function showForwardDetail(w) {
    M.reveal(detailEl, true, 60);
    detailBody.innerHTML = "";

    var head = el("h3", "", w.src);
    var badge = badgeFor(w);
    head.appendChild(el("span", "badge badge-" + badge[0], badge[1]));
    if (w.proper) { head.appendChild(el("span", "badge badge-name", t("bName"))); }
    detailBody.appendChild(head);

    var shRow = el("div", "row");
    shRow.appendChild(el("span", "k", t("kShavian")));
    shRow.appendChild(el("span", "sh big-sh", w.shavian));
    detailBody.appendChild(shRow);

    if (w.ipa) {
      var ipaRow = el("div", "row");
      ipaRow.appendChild(el("span", "k", t("kIpa")));
      ipaRow.appendChild(el("span", "", "/" + w.ipa + "/"));
      detailBody.appendChild(ipaRow);
    }
    if (w.spoken) {
      var spRow = el("div", "row");
      spRow.appendChild(el("span", "k", t("kSpoken")));
      spRow.appendChild(el("span", "", w.spoken));
      detailBody.appendChild(spRow);
    }

    // per-piece variant buttons (hyphenated tokens can have several)
    var pieces = w.pieces || [];
    for (var pi = 0; pi < pieces.length; pi++) {
      var piece = pieces[pi];
      var options = piece.options || [];
      if (options.length < 2) { continue; }
      var key = piece.word || (piece.src || "").toLowerCase();
      var chosen = piece.chosen || 0;
      var box = el("div", "variant-btns");
      if (pieces.length > 1) {
        box.appendChild(el("span", "k", piece.src));
      }
      (function (pieceKey, list) {
        list.forEach(function (option, idx) {
          var label = idx === 0 ? t("kDefault") : t("kVariant") + " " + idx;
          var b = el("button", chosen === idx ? "is-on" : "", label + " ");
          b.appendChild(el("span", "sh", option.shavian));
          b.appendChild(document.createTextNode(" /" + option.ipa + "/"));
          b.type = "button";
          b.addEventListener("click", function () {
            if (idx === 0) { state.variantPick.delete(pieceKey); }
            else { state.variantPick.set(pieceKey, idx); }
            renderForward({ keepSelection: true });
          });
          box.appendChild(b);
        });
      })(key, options);
      detailBody.appendChild(box);
    }
  }

  /* ------------------------------------------------------------- reverse */
  function renderReverse(opts) {
    var keepSelection = opts && opts.keepSelection;
    var text = inputEl.value;
    outputEl.innerHTML = "";
    M.reveal(ipaEl, false);
    if (!keepSelection) { clearDetail(); }
    if (!text.trim()) {
      M.reveal(warnEl, false);
      M.reveal(limitEl, false);
      shownWords = [];
      state.lastRes = null;
      return;
    }
    text = applyLimit(text);

    var res;
    try {
      res = S.shavianToEnglish(text, { mode: fwdOpts().mode });
    } catch (e) {
      // reverse lexicon not loaded yet
      ensureReverse().then(function () { renderReverse(opts); }).catch(showLoadError);
      return;
    }
    var wordRefs = [];
    for (var si = 0; si < res.segments.length; si++) {
      if (res.segments[si].word) { wordRefs.push(res.segments[si].word); }
    }
    res._wordButtons = wordRefs;
    state.lastRes = res;

    renderSegments(res, "rev", function (btn, w, wi) {
      selectReverse(btn, w, wi);
    });

    var guessed = res.words.filter(function (w) { return w.status === "guess" || w.complete === false; });
    M.reveal(warnEl, guessed.length > 0);
    if (guessed.length) {
      warnEl.innerHTML = "";
      warnEl.appendChild(document.createTextNode(t("warnSeg")));
      guessed.forEach(function (w) {
        warnEl.appendChild(el("code", "sh", w.src + " \u2192 " + w.text));
      });
    }
    if (keepSelection) { restoreSelection("rev"); }
  }

  function selectReverse(btn, w, wi) {
    var prev = outputEl.querySelector("button.w.sel");
    if (prev) { prev.classList.remove("sel"); }
    btn.classList.add("sel");
    state.selected = { dir: "rev", index: wi };
    showReverseDetail(w);
    openSheet(btn);
  }

  function showReverseDetail(w) {
    M.reveal(detailEl, true, 60);
    detailBody.innerHTML = "";

    var head = el("h3", w.status === "mixed" ? "" : "sh", w.src);
    var badge = w.status === "guess" || w.complete === false
      ? ["guess", t("bGuess")]
      : (w.status === "mixed" ? ["name", t("bMixed")] : ["dict", sourceName(w.text)]);
    head.appendChild(el("span", "badge badge-" + badge[0], badge[1]));
    detailBody.appendChild(head);

    var enRow = el("div", "row");
    enRow.appendChild(el("span", "k", t("kEnglish")));
    enRow.appendChild(el("span", "", w.text));
    detailBody.appendChild(enRow);

    if (w.ipa) {
      var ipaRow = el("div", "row");
      ipaRow.appendChild(el("span", "k", t("kIpa")));
      ipaRow.appendChild(el("span", "", "/" + w.ipa + "/"));
      detailBody.appendChild(ipaRow);
    }
    if (w.segmented && w.segments && w.segments.length > 1) {
      var segRow = el("div", "row");
      segRow.appendChild(el("span", "k", t("kSplit")));
      segRow.appendChild(el("span", "", w.segments.map(function (s) { return s.text; }).join(" \u00b7 ")));
      detailBody.appendChild(segRow);
    }
    var alts = w.homophones || [];
    if (alts.length) {
      var altRow = el("div", "row");
      altRow.appendChild(el("span", "k", t("kHomophones")));
      altRow.appendChild(el("span", "", alts.join(", ")));
      detailBody.appendChild(altRow);
    }
  }

  /* ------------------------------------------------------------- alphabet */
  var GROUPS = [["tall", "gTall"], ["deep", "gDeep"], ["short", "gShort"], ["ligature", "gLig"]];
  var chartKind = "all";

  function renderChart() {
    var chart = $("chart");
    chart.innerHTML = "";
    GROUPS.forEach(function (g) {
      var wrap = el("div", "chart-group");
      wrap.dataset.kind = g[0];
      wrap.hidden = chartKind !== "all" && chartKind !== g[0];
      wrap.appendChild(el("h4", "", t(g[1])));
      var grid = el("div", "letter-grid");
      S.T.letters.filter(function (l) { return l.k === g[0]; }).forEach(function (l) {
        var card = el("button", "letter-card");
        card.type = "button";
        card.appendChild(el("span", "orb sh", l.c));
        card.appendChild(el("span", "nm", l.n));
        card.appendChild(el("span", "ip", "/" + l.ipa + "/"));
        card.addEventListener("click", function () { showLetter(l); });
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
      chart.appendChild(wrap);
    });
    var filter = $("chartFilter");
    filter.querySelectorAll("button[data-kind]").forEach(function (b) {
      var kind = b.dataset.kind;
      if (kind !== "all") { b.textContent = groupName(kind); }
    });
    M.placeBubble(filter);
  }

  function groupName(kind) {
    var key = GROUPS.filter(function (g) { return g[0] === kind; })[0][1];
    return t(key).split(/\s*[(（]/)[0];
  }

  function buildChartFilter() {
    var filter = $("chartFilter");
    GROUPS.forEach(function (g) {
      var b = el("button", "seg-btn", groupName(g[0]));
      b.type = "button";
      b.dataset.kind = g[0];
      b.setAttribute("aria-pressed", "false");
      filter.appendChild(b);
    });
    filter.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-kind]");
      if (!b) { return; }
      chartKind = b.dataset.kind;
      filter.querySelectorAll("button[data-kind]").forEach(function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      M.select(filter, b);
      clearDetail();
      $("chart").querySelectorAll(".chart-group").forEach(function (group) {
        group.hidden = chartKind !== "all" && chartKind !== group.dataset.kind;
      });
      popCards();
    });
  }

  function popCards() {
    var i = 0;
    $("chart").querySelectorAll(".chart-group:not([hidden]) .letter-card").forEach(function (card) {
      M.animate(card, [{ opacity: 0, transform: "translateY(16px) scale(.6)" }, { opacity: 1, transform: "none" }],
        { duration: 480, delay: Math.min(i++ * 14, 520), easing: M.SPRING, fill: "backwards" });
    });
  }

  function showLetter(l) {
    clearDetail();
    detailBody.innerHTML = "";
    var hero = el("div", "letter-hero");
    hero.appendChild(el("span", "orb sh", l.c));
    var info = el("div");
    info.appendChild(el("h3", "", l.n + "  /" + l.ipa + "/"));
    info.appendChild(el("div", "", l.ex));
    hero.appendChild(info);
    detailBody.appendChild(hero);
    var copy = el("button", "tonal", t("copyLetter"));
    copy.type = "button";
    copy.addEventListener("click", function () {
      copyText(l.c).then(function (ok) {
        copy.textContent = t(ok ? "copied" : "copyFail");
        if (ok) { M.burst(copy); }
      });
    });
    detailBody.appendChild(copy);
    openSheet();
  }

  function updateChrome() {
    var fwd = state.dir === "fwd";
    $("optsFwd").classList.toggle("rev", !fwd);
    $("inputLabel").textContent = t(fwd ? "inEn" : "inSh");
    $("outputLabel").textContent = t(fwd ? "outSh" : "outEn");
    inputEl.placeholder = t(fwd ? "phEn" : "phSh");
    inputEl.classList.toggle("sh", !fwd);
    outputEl.classList.toggle("sh", fwd);
    document.querySelectorAll(".chip").forEach(function (c) {
      c.classList.toggle("on", c.querySelector("input").checked);
    });
    var accent = document.querySelector('input[name="mode"]:checked');
    M.select(document.querySelector(".accentseg"), accent.parentNode);
  }

  function showLoadError() {
    warnEl.textContent = t("warnLoad");
    M.reveal(warnEl, true);
  }

  var reversePromise = null;
  function ensureReverse() {
    if ((window.SHAVIAN_REVERSE && typeof window.SHAVIAN_REVERSE === "string") ||
        (S.D && typeof S.D.reverse === "string")) {
      return Promise.resolve();
    }
    if (!reversePromise) {
      reversePromise = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = "web/reverse.js";
        s.onload = function () { resolve(); };
        s.onerror = function () { reversePromise = null; reject(new Error("reverse lexicon failed to load")); };
        document.head.appendChild(s);
      });
    }
    return reversePromise;
  }

  function markTabs(btns, on) {
    btns.forEach(function (b) {
      b.setAttribute("aria-selected", b === on ? "true" : "false");
      b.tabIndex = b === on ? 0 : -1;
    });
    M.select(on.parentNode, on);
  }

  function slidePanels(sign) {
    document.querySelectorAll("#work .panel").forEach(function (panel, i) {
      M.animate(panel, [{ opacity: 0, transform: "translateX(" + sign * (34 + i * 20) + "px) scale(.97)" }, { opacity: 1, transform: "none" }],
        { duration: 520, easing: M.SPRING });
    });
  }

  function setDir(dir) {
    if (state.dir === dir) { return; }
    state.dir = dir;
    var on = dirBtns.filter(function (b) { return b.dataset.dir === dir; })[0];
    markTabs(dirBtns, on);
    M.burst(on, 8);
    slidePanels(dir === "rev" ? 1 : -1);
    updateChrome();
    if (dir === "rev") {
      ensureReverse().then(function () { render(); }).catch(showLoadError);
    } else {
      render();
    }
  }

  var view = "convert";
  function setView(next) {
    if (view === next) { return; }
    view = next;
    var chart = next === "chart";
    markTabs(viewBtns, viewBtns[chart ? 1 : 0]);
    clearDetail();
    $("viewConvert").hidden = chart;
    $("viewChart").hidden = !chart;
    window.scrollTo(0, 0);
    var shown = $(chart ? "viewChart" : "viewConvert");
    M.animate(shown, [{ opacity: 0, transform: "translateX(" + (chart ? 48 : -48) + "px)" }, { opacity: 1, transform: "none" }],
      { duration: 460, easing: M.EASE });
    if (chart) {
      M.placeBubble($("chartFilter"));
      popCards();
    } else {
      document.querySelectorAll("#viewConvert .seg").forEach(M.placeBubble);
    }
  }

  var renderTimer = null;
  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(function () { render(); }, 60);
  }

  function render(opts) {
    clearTimeout(renderTimer);
    updateChrome();
    if (state.dir === "fwd") { renderForward(opts); } else { renderReverse(opts); }
  }

  /* ------------------------------------------------------------- language */
  var langBtn = $("langBtn"), langMenu = $("langMenu");

  function markLang() {
    var cur = I18N.getLang();
    $("langName").textContent = I18N.langName(cur);
    langBtn.setAttribute("aria-label", t("langLabel") + ": " + I18N.langName(cur));
    langMenu.setAttribute("aria-label", t("langLabel"));
    langMenu.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-checked", b.dataset.lang === cur ? "true" : "false");
    });
  }

  function openMenu(open) {
    if ((langBtn.getAttribute("aria-expanded") === "true") === open) { return; }
    langBtn.setAttribute("aria-expanded", open ? "true" : "false");
    M.reveal(langMenu, open, -12);
    if (!open) { return; }
    langMenu.querySelectorAll("button").forEach(function (b, i) {
      M.animate(b, [{ opacity: 0, transform: "translateX(18px)" }, { opacity: 1, transform: "none" }],
        { duration: 340, delay: i * 28, easing: M.SPRING, fill: "backwards" });
    });
    langMenu.querySelector('[aria-checked="true"]').focus();
  }

  function buildLangMenu() {
    I18N.languages.forEach(function (l) {
      var b = el("button", "", I18N.langName(l));
      b.type = "button";
      b.lang = l;
      b.dataset.lang = l;
      b.setAttribute("role", "menuitemradio");
      b.addEventListener("click", function () {
        openMenu(false);
        langBtn.focus();
        M.transition(function () { I18N.setLang(l); });   // explicit choice is persisted and wins
      });
      langMenu.appendChild(b);
    });
    markLang();
    langBtn.addEventListener("click", function () {
      openMenu(langBtn.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("pointerdown", function (ev) {
      if (!ev.target.closest(".lang")) { openMenu(false); }
    });
    langMenu.addEventListener("keydown", function (ev) {
      var items = Array.prototype.slice.call(langMenu.querySelectorAll("button"));
      var i = items.indexOf(ev.target);
      var step = ev.key === "ArrowDown" ? 1 : ev.key === "ArrowUp" ? -1 : 0;
      if (step) { ev.preventDefault(); items[(i + step + items.length) % items.length].focus(); }
      if (ev.key === "Tab") { openMenu(false); }
    });
  }

  /* ---------------------------------------------------------------- theme */
  function syncTheme() {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.querySelector('meta[name="theme-color"]').setAttribute("content", dark ? "#121019" : "#f7f4ff");
    if (window.SHAVIAN_SHELL) { window.SHAVIAN_SHELL.setDark(dark); }
  }

  $("themeBtn").addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    M.transition(function () {
      document.documentElement.setAttribute("data-theme", next);
      syncTheme();
    }, $("themeBtn"));
    try { localStorage.setItem("shavian-theme", next); } catch (e) { /* private mode */ }
  });

  var booted = false;
  I18N.onChange(function (lang) {
    if (!booted) { return; }
    markLang();
    $("dirSeg").setAttribute("aria-label", t("dirLabel"));
    if (state.selected === null) { clearDetail(); }
    renderChart();
    renderStats();
    render({ keepSelection: true });
  });

  function renderStats() {
    var stats = S.stats();
    var loc = I18N.getLang();
    $("stats").textContent = t("stats", {
      words: stats.words.toLocaleString(loc), rev: stats.rev.toLocaleString(loc)
    });
  }

  /* --------------------------------------------------------------- events */
  var dirBtns = Array.prototype.slice.call(document.querySelectorAll(".dir-btn"));
  var viewBtns = Array.prototype.slice.call(document.querySelectorAll(".viewnav .seg-btn"));

  function wireTabs(btns, activate) {
    btns.forEach(function (b, idx) {
      b.addEventListener("click", function () { activate(b); });
      b.addEventListener("keydown", function (ev) {
        var next = ev.key === "ArrowRight" ? (idx + 1) % btns.length
          : ev.key === "ArrowLeft" ? (idx - 1 + btns.length) % btns.length
          : ev.key === "Home" ? 0 : ev.key === "End" ? btns.length - 1 : -1;
        if (next < 0) { return; }
        ev.preventDefault();
        btns[next].focus();
        activate(btns[next]);
      });
    });
  }
  wireTabs(dirBtns, function (b) { setDir(b.dataset.dir); });
  wireTabs(viewBtns, function (b) { setView(b.dataset.view); });
  $("closeSheet").addEventListener("click", clearDetail);
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") { return; }
    if (!langMenu.hidden) { openMenu(false); langBtn.focus(); } else { clearDetail(); }
  });
  outputEl.addEventListener("keydown", function (ev) {
    if (!ev.target || ev.target.tagName !== "BUTTON") { return; }
    var keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
    if (keys.indexOf(ev.key) < 0) { return; }
    var btns = Array.prototype.slice.call(outputEl.querySelectorAll("button.w"));
    var i = btns.indexOf(ev.target);
    if (i < 0) { return; }
    ev.preventDefault();
    var n = btns.length;
    var next = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? (i + 1) % n
      : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? (i - 1 + n) % n
      : ev.key === "Home" ? 0 : n - 1;
    btns[next].focus();
  });
  inputEl.addEventListener("input", scheduleRender);
  $("optsFwd").addEventListener("change", function (ev) {
    if (ev.target.name === "mode") {
      state.variantPick = new Map();
      clearDetail();
      try { localStorage.setItem("shavian-standard", ev.target.value); } catch (e) { /* private mode */ }
    }
    scheduleRender();
  });
  $("sampleBtn").addEventListener("click", function () {
    shownWords = [];
    if (state.dir === "rev") {
      var o = fwdOpts();
      inputEl.value = S.textToShavian(SAMPLE_EN, { mode: o.mode, abbrev: o.abbrev, namerDot: o.namerDot }).shavian;
    } else {
      inputEl.value = SAMPLE_EN;
    }
    render();
  });
  $("clearBtn").addEventListener("click", function () {
    M.burst($("clearBtn"), 8);
    M.animate(inputEl, [{ opacity: 0.2, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: M.SPRING });
    inputEl.value = "";
    state.variantPick = new Map();
    clearDetail();
    render();
    inputEl.focus();
  });

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (!text) { return Promise.resolve(false); }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  var copyTimer = null;
  $("copyBtn").addEventListener("click", function () {
    var btn = $("copyBtn");
    var outputText = "";
    for (var i = 0; i < outputEl.childNodes.length; i++) { outputText += outputEl.childNodes[i].textContent; }
    copyText(outputText).then(function (ok) {
      $("copyText").textContent = t(ok ? "copied" : "copyFail");
        btn.classList.toggle("done", ok);
        if (ok) { M.burst(btn, 14); }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
          btn.classList.remove("done");
          $("copyText").textContent = t("copy");
        }, 1600);
    });
  });

  /* ---------------------------------------------------------------- init */
  function boot() {
    I18N.apply(document);
    var standard = null;
    try { standard = localStorage.getItem("shavian-standard"); } catch (e) { standard = null; }
    var radio = document.querySelector('input[name="mode"][value="' + (standard === "ga" ? "ga" : "readlex") + '"]');
    radio.checked = true;
    buildLangMenu();
    buildChartFilter();
    renderChart();
    renderStats();
    $("dirSeg").setAttribute("aria-label", t("dirLabel"));
    inputEl.value = SAMPLE_EN;
    booted = true;
    syncTheme();
    M.drift($("backdrop"));
    render();
    M.watchSegments();
    document.querySelectorAll("#viewConvert > *").forEach(function (node, i) {
      M.animate(node, [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }],
        { duration: 600, delay: i * 70, easing: M.SPRING, fill: "backwards" });
    });
    registerServiceWorker();
    // When a service worker is controlling the page, warm the reverse lexicon
    // in the background so Shavian -> English also works offline later.
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      setTimeout(function () {
        if (!window.SHAVIAN_REVERSE) { fetch("web/reverse.js").catch(function () {}); }
      }, 2500);
    }
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) { return; }
    var proto = location.protocol;
    if (proto !== "https:" && proto !== "file:" && location.hostname !== "127.0.0.1" &&
        location.hostname !== "localhost") { return; }
    if (proto === "file:") { return; }
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* offline unsupported */ });
    });
  }

  // Manual choice always wins; otherwise the web uses geo-IP and an installed
  // PWA checks the system language first.
  var saved = I18N.savedLang();
  if (saved) {
    I18N.setLang(saved, { silent: true });
  } else {
    I18N.setLang("en", { silent: true, persist: false });
  }
  boot();
  if (!saved) {
    LANGDETECT.detectLanguage().then(function (lang) {
      if (!I18N.manualLang()) { I18N.setLangAuto(lang); }
    }).catch(function () { /* English stays */ });
  }
})();
