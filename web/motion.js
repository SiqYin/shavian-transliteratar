/* Motion primitives: ripples, bubbles, sliding indicators and reveal/hide. */
(function () {
  "use strict";
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var SPRING = "cubic-bezier(.3,1.5,.55,1)", EASE = "cubic-bezier(.2,0,0,1)";

  function animate(node, frames, opts) {
    if (reduce.matches || !node.animate) { return null; }
    return node.animate(frames, opts);
  }

  function reveal(node, visible, dy) {
    var leaving = node.leaving;
    if (visible) {
      if (leaving) { node.leaving = null; leaving.cancel(); }
      if (node.hidden) {
        node.hidden = false;
        animate(node, [
          { opacity: 0, transform: "translateY(" + (dy || 10) + "px) scale(.96)" },
          { opacity: 1, transform: "none" }
        ], { duration: 420, easing: SPRING });
      }
      return;
    }
    if (node.hidden || leaving) { return; }
    var a = animate(node, [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(" + (dy || 10) + "px) scale(.96)" }
    ], { duration: 180, easing: EASE, fill: "forwards" });
    if (!a) { node.hidden = true; return; }
    node.leaving = a;
    a.onfinish = function () { node.hidden = true; node.leaving = null; a.cancel(); };
  }

  function placeBubble(seg) {
    var bubble = seg.querySelector(":scope > .seg-bubble");
    var on = seg.querySelector(":scope > .seg-btn.is-active");
    if (!bubble || !on || !on.offsetWidth) { return; }
    bubble.style.width = on.offsetWidth + "px";
    bubble.style.height = on.offsetHeight + "px";
    bubble.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
  }

  function select(seg, node) {
    seg.querySelectorAll(":scope > .seg-btn").forEach(function (b) {
      b.classList.toggle("is-active", b === node);
    });
    placeBubble(seg);
  }

  function watchSegments() {
    var segs = document.querySelectorAll(".seg");
    var ro = window.ResizeObserver ? new window.ResizeObserver(function (entries) {
      entries.forEach(function (e) { placeBubble(e.target.closest(".seg")); });
    }) : null;
    segs.forEach(function (seg) {
      placeBubble(seg);
      if (ro) {
        ro.observe(seg);
        seg.querySelectorAll(":scope > .seg-btn").forEach(function (b) { ro.observe(b); });
      }
      setTimeout(function () { seg.classList.add("ready"); }, 60);
    });
  }

  function ripple(ev) {
    if (reduce.matches || !ev.target.closest) { return; }
    var host = ev.target.closest("button, .seg-btn, .chip");
    if (!host) { return; }
    var r = host.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 2.2;
    var clip = document.createElement("span");
    clip.className = "ripple-clip";
    clip.style.left = r.left + "px";
    clip.style.top = r.top + "px";
    clip.style.width = r.width + "px";
    clip.style.height = r.height + "px";
    clip.style.borderRadius = window.getComputedStyle(host).borderRadius;
    var ink = document.createElement("span");
    ink.style.width = ink.style.height = size + "px";
    ink.style.left = ev.clientX - r.left - size / 2 + "px";
    ink.style.top = ev.clientY - r.top - size / 2 + "px";
    clip.appendChild(ink);
    document.body.appendChild(clip);
    var a = animate(ink, [
      { transform: "scale(0)", opacity: 0.22 },
      { transform: "scale(1)", opacity: 0 }
    ], { duration: 560, easing: EASE, fill: "forwards" });
    if (!a) { clip.remove(); return; }
    a.onfinish = function () { clip.remove(); };
  }

  function burst(node, count) {
    if (reduce.matches) { return; }
    var r = node.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (var i = 0; i < (count || 10); i++) {
      var b = document.createElement("span");
      var size = 6 + Math.random() * 14;
      var angle = Math.random() * Math.PI * 2, dist = 28 + Math.random() * 56;
      b.className = "burst";
      b.style.width = b.style.height = size + "px";
      b.style.left = x - size / 2 + "px";
      b.style.top = y - size / 2 + "px";
      document.body.appendChild(b);
      var a = animate(b, [
        { transform: "translate(0,0) scale(.3)", opacity: 1 },
        { transform: "translate(" + Math.cos(angle) * dist + "px," + (Math.sin(angle) * dist - 26) + "px) scale(1)", opacity: 0 }
      ], { duration: 520 + Math.random() * 380, easing: EASE, fill: "forwards" });
      if (!a) { b.remove(); continue; }
      a.onfinish = (function (n) { return function () { n.remove(); }; })(b);
    }
  }

  function drift(host) {
    var letters = "𐑐𐑑𐑒𐑖𐑗𐑙𐑚𐑤𐑥𐑧𐑱𐑴𐑿𐑸";
    var glyphs = Array.from(letters);
    for (var i = 0; i < 12; i++) {
      var s = document.createElement("span");
      var size = 34 + (i * 37) % 62;
      s.className = "floater sh";
      s.textContent = i % 3 === 2 ? "" : glyphs[(i * 5) % glyphs.length];
      s.style.width = s.style.height = size + "px";
      s.style.fontSize = size * 0.4 + "px";
      s.style.left = (i * 83 + 3) % 96 + "%";
      s.style.animationDuration = 26 + (i * 7) % 22 + "s";
      s.style.animationDelay = -((i * 11) % 40) + "s";
      host.appendChild(s);
    }
  }

  function transition(update, origin) {
    var root = document.documentElement;
    if (reduce.matches || !document.startViewTransition) { update(); return; }
    if (origin) { root.classList.add("vt-circle"); }
    var vt = document.startViewTransition(update);
    if (origin) {
      vt.ready.then(function () {
        var r = origin.getBoundingClientRect();
        var x = r.left + r.width / 2, y = r.top + r.height / 2;
        var far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + far + "px at " + x + "px " + y + "px)"] },
          { duration: 620, easing: EASE, pseudoElement: "::view-transition-new(root)" });
      }).catch(function () {});
    }
    vt.finished.then(function () { root.classList.remove("vt-circle"); }).catch(function () {});
  }

  document.addEventListener("pointerdown", ripple, { passive: true });

  window.MOTION = {
    SPRING: SPRING, EASE: EASE, animate: animate, reveal: reveal, select: select,
    placeBubble: placeBubble, watchSegments: watchSegments, burst: burst, drift: drift,
    transition: transition
  };
})();
