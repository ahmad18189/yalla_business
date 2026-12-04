/* Home page dot swarm (Yalla UI ParticleSwarm, built into yalla-swarm.js).
   Sections mark their spot with data-swarm and their shapes with data-swarm-shape. The hero's picture spot shows the
   YB mark as a living, beating swarm (NABD means pulse). Colours follow the page's light/dark mode. */
(function () {
  "use strict";
  var canvas = document.querySelector("canvas.sm-nabd-field");
  if (!canvas || !window.YallaSwarm) return;

  // Deep purple and teal read on the light page; glowing lilac and mint on the dark one. "white" is the pet's eyes.
  // The redesign preview (body#yb-v3) uses darker colours and bigger, fuller dots in light mode, where thin pale
  // dots were hard to read; the live page keeps its look until the preview replaces it.
  var PREVIEW = !!document.getElementById("yb-v3");
  var PALETTES = {
    light: PREVIEW
      ? { lilac: "#5B1A9E", violet: "#7E22CE", mint: "#0B8480", amber: "#B45309", rose: "#BE123C", white: "#1A0D2E", indigo: "#3730A3" }
      : { lilac: "#7E22CE", violet: "#9333EA", mint: "#00A9A5", amber: "#D97706", rose: "#E11D48", white: "#2A1B4A", indigo: "#4F46E5" },
    // indigo is Yalla ERP Plus's brand colour (#6366f1), for its "+" tile in the plans section.
    dark: { lilac: "#D6B0FF", violet: "#A878FF", mint: "#5EE0D6", amber: "#FFB547", rose: "#FF7A8A", white: "#F3F0FA", indigo: "#A5B4FC" }
  };
  var LOOKS = {
    light: PREVIEW ? { dotScale: 1.6, opacity: 1.3 } : { dotScale: 1, opacity: 1 },
    dark: { dotScale: 1, opacity: 1 }
  };

  /* The YB mark (logo-mark.png) on an 80 x 53 grid, one bit a cell. */
  var YB_W = 80, YB_H = 53, YB_BITS = "/z8AAAD8//9/AP8/AAAA/v///wP+fwAAAP7///8H/P8AAAD/////H/j/AACA/////x/4/wEAwP////8/8P8DAMD/////f/D/AwDg/////3/g/wcA8P//////wP8PAPD//////4D/DwD4/wAA/P+A/x8A/H8AAPD/AP8/AP4/AADg/wD+PwD+HwAA4P8A/n8A/x8AAOD/APz/gP8PAADg/wD8/4D/BwAA4P8A+P/B/wcAAPD/APD/4/8DAADwfwDg/+H/AQAA+H8A4P/x/wEAAPw/AMD/+P8A/P//PwCAf/h/AP7//x8AgD/8PwD+//8PAAA//j8A////BwAAHv4fgP///wMAAA7/D8D///8AAACM/w/A////AAAAwP8H4P///wMAAMD/A/D///8HAADg/wP4////BwAA8P8BAACA/w8AAPD/AAAAAP4PAAD4/wAAAAD+HwAA/H8AAAAA/B8AAPw/AAAAAPwfAAD+HwAAAAD8HwAA/x8AAAAA/B8AgP8PAAAAAP4fAID/BwAAAAD+HwDA/wcAAAAA/w8A4P8DAAAAgP8PAOD/AQAAAOD/DwDw/wD4/////wcA+P8A/P////8HAPx/AP7/////AwD8PwD//////wEA/j8A//////8BAP8fgP//////AAD/D8D/////PwCA/w/A/////x8AwP8H4P////8HAOD/A/D/////AAA=";
  var ybBits = null;
  function drawYB(g, x, y, w) {
    if (!ybBits) ybBits = atob(YB_BITS);
    var h = w * YB_H / YB_W, cw = w / YB_W, ch = h / YB_H, ox = x - w / 2, oy = y - h / 2, i, j, k;
    for (j = 0; j < YB_H; j++) for (i = 0; i < YB_W; i++) {
      k = j * YB_W + i;
      if (ybBits.charCodeAt(k >> 3) >> (k & 7) & 1) g.fillRect(ox + i * cw, oy + j * ch, cw + 0.08, ch + 0.08);
    }
  }
  function disc(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function blink(t) { var ph = (t % 3.2) / 3.2; return ph < 0.07 ? 1 - Math.sin(ph / 0.07 * Math.PI) * 0.9 : 1; }
  /* Eyes follow the pet's gaze inside their sockets, blink, close when it dozes and widen when it is happy. */
  function eye(x, y) {
    return function (t, p) {
      var open = Math.max(0.12, blink(t) * (1 - 0.88 * p.sleepy) * (1 - 0.88 * p.blink));
      return [1 + p.joy * 0.18, 0, p.lx * 1.6, p.ly * 1.3, x, y, open];
    };
  }
  var SHAPES = {
    /* The YB mark; it beats like a pulse. */
    yb: { pulse: true, parts: [{ fill: true, draw: function (g) { drawYB(g, 50, 50, 100); } }] },
    /* The YB mark as a pet: the B's top band is its face, with a smile in the B's upper opening. */
    "yb-pet": { pulse: true, parts: [
      { fill: true, color: "white", draw: function (g) { disc(g, 64, 23.5, 3.2); }, anim: eye(64, 23.5) },
      { fill: true, color: "white", draw: function (g) { disc(g, 77, 23.5, 3.2); }, anim: eye(77, 23.5) },
      { w: 2.6, color: "amber", draw: function (g) { g.beginPath(); g.arc(71, 31.5, 5, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); },
        anim: function (t, p) { return [1 + p.joy * 0.25, 0, 0, 0, 71, 35, 1 - 0.6 * p.sleepy]; } },
      { cut: true, draw: function (g) { disc(g, 64, 23.5, 5.3); disc(g, 77, 23.5, 5.3); } },
      { fill: true, draw: function (g) { drawYB(g, 50, 50, 100); } }
    ] },
    /* Yalla ERP Plus: a rounded app tile with three rising report bars (no plus sign: a cross shape is not used).
       The bars rise and settle in turn, like live figures. */
    "erp-bars": { pulse: true, parts: [
      { fill: true, draw: function (g) { rrect(g, 24, 52, 13, 26, 4); }, anim: bar(0) },
      { fill: true, draw: function (g) { rrect(g, 43.5, 38, 13, 40, 4); }, anim: bar(0.5) },
      { fill: true, draw: function (g) { rrect(g, 63, 22, 13, 56, 4); }, anim: bar(1) },
      { w: 5, draw: function (g) { g.beginPath(); roundPath(g, 8, 8, 84, 84, 20); g.stroke(); } }
    ] },
    /* YallaSign: a pen signing its name on a line. The pen writes; the signature keeps still. */
    "sign-pen": { parts: [
      { fill: true, color: "violet", draw: function (g) {
          g.save(); g.translate(70, 32); g.rotate(Math.PI * 0.25);
          rrect(g, -5, -30, 10, 34, 3); g.beginPath(); g.moveTo(-5, 6); g.lineTo(5, 6); g.lineTo(0, 16); g.closePath(); g.fill();
          g.restore();
        },
        anim: function (t) { return [1, Math.sin(t * 7) * 0.06, Math.sin(t * 3.5) * 3, Math.cos(t * 7) * 1.2, 63, 40]; } },
      { w: 4.6, draw: function (g) {
          g.beginPath(); g.moveTo(10, 66);
          g.bezierCurveTo(16, 40, 30, 38, 28, 60); g.bezierCurveTo(26, 78, 42, 74, 46, 58);
          g.bezierCurveTo(50, 44, 58, 50, 56, 62); g.bezierCurveTo(55, 72, 66, 70, 76, 58); g.stroke();
        } },
      { w: 2.6, color: "amber", draw: function (g) { g.beginPath(); g.moveTo(10, 84); g.lineTo(90, 84); g.stroke(); } }
    ] }
  };
  /* A bar that grows up from its base and settles, offset in time per bar. */
  function bar(delay) {
    return function (t) { var k = 0.9 + 0.1 * Math.sin((t - delay) * 2.2); return [1, 0, 0, 0, 50, 78, k]; };
  }
  function rrect(g, x, y, w, h, r) { g.beginPath(); roundPath(g, x, y, w, h, r); g.fill(); }
  function roundPath(g, x, y, w, h, r) {
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  var root = document.documentElement;
  var mode = function () { return root.getAttribute("data-sm-mode") === "dark" ? "dark" : "light"; };
  var swarm = window.YallaSwarm.createParticleSwarm(canvas, {
    palette: PALETTES[mode()], tint: "lilac", shapes: SHAPES,
    dotScale: LOOKS[mode()].dotScale, opacity: LOOKS[mode()].opacity
  });
  swarm.start();
  // Page parts that change a spot's shapes (the plans tabs) call refresh on this.
  window.ybSwarm = swarm;
  // The living mark now fills the hero's picture spot; the 3D render stays underneath as the fallback.
  root.classList.add("yb-swarm-on");

  var current = mode();
  new MutationObserver(function () {
    var next = mode();
    if (next !== current) {
      current = next;
      swarm.setPalette(PALETTES[next]);
      if (swarm.setLook) swarm.setLook(LOOKS[next]);
    }
  }).observe(root, { attributes: true, attributeFilter: ["data-sm-mode"] });
})();
