/* Shavian Transliteratar — browser UI.
 * Depends on window.SHAVIAN (engine.js + tables.js + data.js + lts.js), I18N, LANGDETECT. */
(function () {
  "use strict";
  var S = window.SHAVIAN, I18N = window.I18N, LANGDETECT = window.LANGDETECT;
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
    limitEl.hidden = true;
    if (countWords(text) > MAX_WORDS) {
      limitEl.hidden = false;
      limitEl.textContent = t("warnLimit");
      return truncateToWords(text, MAX_WORDS);
    }
    return text;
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

  /* Build DOM for res.segments; returns the list of clickable word buttons. */
  function renderSegments(res, dir, onSelect) {
    outputEl.innerHTML = "";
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
    if (!btn) { detailEl.hidden = true; state.selected = null; return; }
    btn.classList.add("sel");
    var res = state.lastRes;
    var word = res && res._wordButtons ? res._wordButtons[sel.index] : null;
    if (word) {
      if (dir === "fwd") { showForwardDetail(word); } else { showReverseDetail(word); }
    }
  }

  function clearDetail() {
    detailEl.hidden = true;
    detailBody.innerHTML = "";
    state.selected = null;
  }

  /* ------------------------------------------------------------- forward */
  function renderForward(opts) {
    var keepSelection = opts && opts.keepSelection;
    var text = inputEl.value;
    outputEl.innerHTML = "";
    if (!keepSelection) { clearDetail(); }
    if (!text.trim()) {
      ipaEl.hidden = true;
      warnEl.hidden = true;
      limitEl.hidden = true;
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

    ipaEl.hidden = !res.ipa;
    ipaEl.textContent = res.ipa;

    if (res.unknown.length) {
      warnEl.hidden = false;
      warnEl.innerHTML = "";
      warnEl.appendChild(document.createTextNode(t("warnOov")));
      res.unknown.forEach(function (w) { warnEl.appendChild(el("code", "", w)); });
    } else {
      warnEl.hidden = true;
    }
    if (keepSelection) { restoreSelection("fwd"); }
  }

  function selectForward(btn, w, wi) {
    var prev = outputEl.querySelector("button.w.sel");
    if (prev) { prev.classList.remove("sel"); }
    btn.classList.add("sel");
    state.selected = { dir: "fwd", index: wi };
    showForwardDetail(w);
  }

  function badgeFor(w) {
    if (w.status === "abbrev") { return ["abbrev", t("bAbbrev")]; }
    if (w.status === "num") { return ["num", t("bNum")]; }
    if (w.status === "spell") { return ["spell", t("bSpell")]; }
    if (w.status === "guess") { return ["guess", t("bGuess")]; }
    return ["dict", t("bDict")];
  }

  function showForwardDetail(w) {
    detailEl.hidden = false;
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
      var variants = piece.variants || [];
      if (!variants.length) { continue; }
      var key = piece.word || (piece.src || "").toLowerCase();
      var chosen = piece.chosen || 0;
      var box = el("div", "variant-btns");
      if (pieces.length > 1) {
        box.appendChild(el("span", "k", piece.src));
      }
      (function (pieceKey, pieceWord, modeWord) {
        function vbtn(label, idx) {
          var b = el("button", chosen === idx ? "is-on" : "", label);
          b.type = "button";
          b.addEventListener("click", function () {
            if (idx === 0) { state.variantPick.delete(pieceKey); }
            else { state.variantPick.set(pieceKey, idx); }
            renderForward({ keepSelection: true });
          });
          return b;
        }
        var mode = fwdOpts().mode;
        box.appendChild(vbtn(t("kDefault") + " /" + S.phonesToIPA(piece.phones, mode, modeWord) + "/", 0));
        variants.forEach(function (v, i) {
          box.appendChild(vbtn(t("kVariant") + " " + (i + 1) + " /" + S.phonesToIPA(v, mode, modeWord) + "/", i + 1));
        });
      })(key, piece.word, piece.word);
      detailBody.appendChild(box);
    }
  }

  /* ------------------------------------------------------------- reverse */
  function renderReverse(opts) {
    var keepSelection = opts && opts.keepSelection;
    var text = inputEl.value;
    outputEl.innerHTML = "";
    ipaEl.hidden = true;
    if (!keepSelection) { clearDetail(); }
    if (!text.trim()) { warnEl.hidden = true; limitEl.hidden = true; state.lastRes = null; return; }
    text = applyLimit(text);

    var res;
    try {
      res = S.shavianToEnglish(text, {});
    } catch (e) {
      // reverse lexicon not loaded yet
      ensureReverse().then(function () { renderReverse(opts); }).catch(function () {
        warnEl.hidden = false;
        warnEl.textContent = t("warnLoad");
      });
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
    if (guessed.length) {
      warnEl.hidden = false;
      warnEl.innerHTML = "";
      warnEl.appendChild(document.createTextNode(t("warnSeg")));
      guessed.forEach(function (w) {
        warnEl.appendChild(el("code", "sh", w.src + " \u2192 " + w.text));
      });
    } else {
      warnEl.hidden = true;
    }
    if (keepSelection) { restoreSelection("rev"); }
  }

  function selectReverse(btn, w, wi) {
    var prev = outputEl.querySelector("button.w.sel");
    if (prev) { prev.classList.remove("sel"); }
    btn.classList.add("sel");
    state.selected = { dir: "rev", index: wi };
    showReverseDetail(w);
  }

  function showReverseDetail(w) {
    detailEl.hidden = false;
    detailBody.innerHTML = "";

    var head = el("h3", w.status === "mixed" ? "" : "sh", w.src);
    var badge = w.status === "guess" || w.complete === false
      ? ["guess", t("bGuess")]
      : (w.status === "mixed" ? ["name", t("bMixed")] : ["dict", t("bDict")]);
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
  function renderChart() {
    var groups = [
      ["tall", "gTall"], ["deep", "gDeep"], ["short", "gShort"], ["ligature", "gLig"]
    ];
    var chart = $("chart");
    chart.innerHTML = "";
    groups.forEach(function (g) {
      var wrap = el("div", "chart-group");
      wrap.appendChild(el("h4", "", t(g[1])));
      var grid = el("div", "letter-grid");
      S.T.letters.filter(function (l) { return l.k === g[0]; }).forEach(function (l) {
        var card = el("div", "letter-card");
        card.appendChild(el("div", "ch sh", l.c));
        card.appendChild(el("div", "nm", l.n));
        card.appendChild(el("div", "ip", "/" + l.ipa + "/"));
        card.appendChild(el("div", "ex", l.ex));
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
      chart.appendChild(wrap);
    });
  }

  function updateChrome() {
    var fwd = state.dir === "fwd";
    $("optsFwd").style.display = fwd ? "" : "none";
    $("inputLabel").textContent = t(fwd ? "inEn" : "inSh");
    $("outputLabel").textContent = t(fwd ? "outSh" : "outEn");
    inputEl.placeholder = t(fwd ? "phEn" : "phSh");
    inputEl.classList.toggle("sh", !fwd);
    outputEl.classList.toggle("sh", fwd);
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

  function setDir(dir) {
    state.dir = dir;
    document.querySelectorAll(".dir-btn").forEach(function (b) {
      var on = b.dataset.dir === dir;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    updateChrome();
    if (dir === "rev") {
      ensureReverse().then(function () { render(); }).catch(function () {
        warnEl.hidden = false;
        warnEl.textContent = t("warnLoad");
      });
    } else {
      render();
    }
  }

  var renderTimer = null;
  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(function () { render(); }, 60);
  }

  function render() {
    clearTimeout(renderTimer);
    updateChrome();
    if (state.dir === "fwd") { renderForward(); } else { renderReverse(); }
  }

  /* ------------------------------------------------------------- language */
  function buildLangSelect() {
    var sel = $("langSelect");
    sel.innerHTML = "";
    I18N.languages.forEach(function (l) {
      var o = el("option", "", I18N.langName(l));
      o.value = l;
      sel.appendChild(o);
    });
    sel.value = I18N.getLang();
    sel.addEventListener("change", function () {
      I18N.setLang(sel.value);   // explicit choice is persisted and wins
    });
  }

  var booted = false;
  I18N.onChange(function (lang) {
    if (!booted) { return; }
    $("langSelect").value = lang;
    var tb = document.querySelector(".toolbar");
    if (tb) { tb.setAttribute("aria-label", t("dirLabel")); }
    renderChart();
    renderStats();
    render();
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
  dirBtns.forEach(function (b, idx) {
    b.addEventListener("click", function () { setDir(b.dataset.dir); });
    b.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft" || ev.key === "Home" || ev.key === "End") {
        ev.preventDefault();
        var next;
        if (ev.key === "ArrowRight") { next = (idx + 1) % dirBtns.length; }
        else if (ev.key === "ArrowLeft") { next = (idx - 1 + dirBtns.length) % dirBtns.length; }
        else if (ev.key === "Home") { next = 0; }
        else { next = dirBtns.length - 1; }
        dirBtns[next].focus();
        setDir(dirBtns[next].dataset.dir);
      }
    });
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
  $("optsFwd").addEventListener("change", scheduleRender);
  $("sampleBtn").addEventListener("click", function () {
    if (state.dir === "rev") {
      var o = fwdOpts();
      inputEl.value = S.textToShavian(SAMPLE_EN, { mode: o.mode, abbrev: o.abbrev, namerDot: o.namerDot }).shavian;
    } else {
      inputEl.value = SAMPLE_EN;
    }
    render();
  });
  $("clearBtn").addEventListener("click", function () {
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
      btn.textContent = t(ok ? "copied" : "copyFail");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { btn.textContent = t("copy"); }, 1600);
    });
  });

  /* ---------------------------------------------------------------- init */
  function boot() {
    buildLangSelect();
    renderChart();
    renderStats();
    I18N.apply(document);
    var tb = document.querySelector(".toolbar");
    if (tb) { tb.setAttribute("aria-label", t("dirLabel")); }
    inputEl.value = SAMPLE_EN;
    booted = true;
    render();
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
