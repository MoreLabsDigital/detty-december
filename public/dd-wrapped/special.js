// Full-bleed chapters. Times are seconds in playback and in the GIF encoder.
const specialTimes = { mix: 6.6, clock: 7.8, persona: 4.8 };
const pinkInk = "#ff388b",
  lemon = "#ffdb21",
  acid = "#c2ff36",
  midnight = "#070f2c";
const beatLength = 0.55;
const easeOut = (n) => 1 - (1 - clamp(n)) ** 3;
function blossom(c, x, y, r, angle = 0, color = "#fff", fat = 0.3) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    c.fillRect(-r, (-r * fat) / 2, 2 * r, r * fat);
    c.rotate(Math.PI / 4);
  }
  c.restore();
}
function word(c, v, x, y, px, ink, font = "700 DM", width = 331, space = 0) {
  c.save();
  c.fillStyle = ink;
  c.font = font.replace(" ", " " + px + "px ");
  c.textAlign = "center";
  c.textBaseline = "middle";
  if ("letterSpacing" in c) c.letterSpacing = space + "px";
  c.fillText(v, x, y, width);
  c.restore();
}
function radial(c, x, y, r, stops) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [k, v] of stops) g.addColorStop(k, v);
  return g;
}
function disc(c, x, y, r, fill, stroke = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = fill;
    c.stroke();
  } else {
    c.fillStyle = fill;
    c.fill();
  }
}
function light(c, x, y, r, color) {
  c.fillStyle = radial(c, x, y, r, [
    [0, color],
    [1, color.slice(0, 7) + "00"],
  ]);
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
let grooves;
function vinyl() {
  if (grooves) return grooves;
  const cv = canvasOf(690);
  cv.height = 690;
  const c = cv.getContext("2d");
  c.scale(3, 3);
  c.translate(115, 115);
  // Repeat a narrow radial colour ramp at every groove, interrupted by track dividers.
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 115);
  for (let i = 0; i < 69; i++) {
    const cut = i % 13 === 0;
    g.addColorStop(i / 69, "#060609");
    g.addColorStop((i + 0.46) / 69, cut ? "#56565a" : "#2d2c32");
    g.addColorStop((i + 0.95) / 69, "#101013");
  }
  disc(c, 0, 0, 114, g);
  const sheen = c.createConicGradient(-0.55, 0, 0);
  for (let j = 0; j < 2; j++) {
    for (const [k, v] of [
      [0, "#ffffff00"],
      [0.21, "#aeaab200"],
      [0.35, "#eeeaff45"],
      [0.4, "#fbedff25"],
      [0.52, "#ffffff00"],
      [0.74, "#ff308916"],
      [0.9, "#ffffff00"],
    ])
      sheen.addColorStop((j + k) / 2, v);
  }
  disc(c, 0, 0, 113, sheen);
  disc(c, 0, 0, 114, "#73676e", 1);
  disc(c, 0, 0, 111, "#09090c", 2);
  disc(c, 0, 0, 40, "#040405");
  disc(c, 0, 0, 38, pinkInk);
  disc(c, 0, 0, 34, "#16001544", 0.8);
  blossom(c, 0, 0, 22, 0, "#0a090b", 0.38);
  disc(c, 0, 0, 2, pinkInk);
  return (grooves = cv);
}
function soundScene(c, s, t, w, h) {
  const beat = ((t + 0.00001) / beatLength) % 1,
    bump = Math.exp(-beat * 8),
    y = -127;
  const reach = Math.hypot(w, h) * 0.56 + 105;
  for (let r = 100 + ((t % 0.9) * 83) / 0.9; r < reach; r += 83) {
    c.globalAlpha = 0.46 * Math.exp(-(r - 100) / 209);
    disc(c, 0, y, r, pinkInk, 1.6);
  }
  c.globalAlpha = 1;
  light(c, 0, y + 14, 191 + bump * 21, "#ff157dba");
  c.save();
  c.translate(0, y);
  c.rotate((t * TAU) / 2.2);
  c.scale(1 + bump * 0.068, 1 + bump * 0.068);
  c.drawImage(vinyl(), -115, -115, 230, 230);
  c.restore();
  for (let j = 0; j < 14; j++) {
    const amp = 0.54 + 0.46 * wave(t * (1.48 + j * 0.071) + j * 0.28);
    const v = 9 + amp * (21 + 11 * Math.sin((Math.PI * j) / 13)) + 10 * bump;
    c.fillStyle = beat < 0.135 ? "#fff" : acid;
    c.beginPath();
    c.roundRect((j - 6.5) * 13 - 4, 50 - v, 8, v, 4);
    c.fill();
  }
  word(
    c,
    s.genre ? "THE SOUND OF YOUR DECEMBER" : "YOUR TOP SCENE",
    0,
    88,
    11,
    "#fff",
    "700 DM",
    310,
    2,
  );
  word(c, s.title, 0, 137, 52, pinkInk, "400 Poster", 324);
  word(c, s.lines[0], 0, 194, 17, "#fff4fb");
  word(c, s.lines[1], 0, 218, 17, "#fff4fb");
}
const frac = (n) => n - Math.floor(n);
const seed = (n) => frac(Math.sin(n * 77.335 + 9.133) * 31921.733);
function timeScene(c, s, t, w, h) {
  const y = -126,
    read = Math.min(1, t / 3.2),
    minutes = (2 * 720 + (s.total % 720)) * easeOut(read);
  const rise = easeOut((t - 3.4) / 1.2);
  light(c, 0, y, 322, "#202862bc");
  for (let j = 0; j < Math.min(230, (w * h) / 2900); j++) {
    const x = (seed(j) - 0.5) * w,
      sy = (seed(j + 500) - 0.5) * h;
    if (Math.abs(x) < 165 && sy > -20 && sy < 222) continue;
    c.globalAlpha =
      0.52 + 0.45 * wave(t * (0.28 + 0.36 * seed(j + 14)) + seed(j + 23));
    blossom(
      c,
      x,
      sy,
      1 + 4.7 * seed(j + 7) ** 4,
      j * 0.37,
      j % 6 ? "#dce8ff" : lemon,
      0.24,
    );
  }
  c.globalAlpha = 1;
  const travel = ((t + 2.35) % 3.15) / 1.12;
  if (travel < 1) {
    c.save();
    c.translate(
      -w * 0.56 + travel * (w * 1.15 + 144),
      -h * 0.47 + travel * h * 0.35,
    );
    c.rotate(0.32);
    const g = c.createLinearGradient(-138, 0, 0, 0);
    g.addColorStop(0, "#bdd9ff00");
    g.addColorStop(1, "white");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-138, 0);
    c.lineTo(0, -1.9);
    c.lineTo(0, 1.9);
    c.fill();
    blossom(c, 0, 0, 5);
    c.restore();
  }
  if (rise > 0) {
    const R = Math.max(275, h * 0.49),
      sunY = h * 0.5 + (1 - rise) * R;
    light(c, 0, sunY, R, "#ff5b16dd");
    light(c, 0, sunY + 26, R * 0.57, "#ff9305e8");
    light(c, 0, sunY + 10, 102, "#ffd942d9");
  }
  c.save();
  c.translate(0, y);
  c.shadowBlur = 28;
  c.shadowColor = "#ffce257a";
  disc(c, 0, 0, 105, lemon);
  c.shadowBlur = 0;
  disc(c, 0, 0, 96, "#0a1233");
  disc(c, 0, 0, 94, "#202b54", 1.4);
  for (let i = 0; i < 60; i++) {
    c.save();
    c.rotate((i * TAU) / 60);
    c.fillStyle = i % 5 ? "#858faf" : lemon;
    c.fillRect(i % 5 ? -0.65 : -1.65, -89, i % 5 ? 1.3 : 3.3, i % 5 ? 5 : 10);
    c.restore();
  }
  for (let j = 0; j < 4; j++)
    word(
      c,
      [12, 3, 6, 9][j],
      Math.round(65 * wave(j / 4)),
      Math.round(-65 * wave(j / 4 + 0.25)),
      17,
      "#ffef9e",
    );
  function hand(k, len, width, ink) {
    c.save();
    c.rotate((minutes * k * Math.PI) / 180);
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0, 6);
    c.lineTo(0, -len);
    c.stroke();
    c.restore();
  }
  hand(0.5, 50, 8, lemon);
  hand(6, 76, 5, "#fff");
  disc(c, 0, 0, 7.5, lemon);
  disc(c, 0, 0, 3, midnight);
  c.restore();
  const d = Math.floor(minutes),
    str =
      (Math.floor(d / 60) % 12 || 12) + ":" + String(d % 60).padStart(2, "0");
  const done = read >= 1,
    shift = done ? easeOut((t - 3.2) / 0.21) : 0;
  word(c, str, -24 * shift, 46, 84, lemon, "400 Poster", 224);
  if (done) {
    c.globalAlpha = shift;
    word(c, s.suffix, 74, 62, 27, lemon, "400 Poster");
    c.globalAlpha = 1;
  }
  if (t >= 3.4) {
    const a = easeOut((t - 3.4) / 0.54);
    c.globalAlpha = a;
    word(
      c,
      "Latest home time.",
      0,
      127 + 14 * (1 - a),
      29,
      "#fff",
      "700 DM",
      325,
      -1,
    );
    word(c, s.clockLines[0], 0, 175 + 14 * (1 - a), 17, "#fff");
    word(c, s.clockLines[1], 0, 199 + 14 * (1 - a), 17, "#fff");
    c.globalAlpha = 1;
  }
}
const cardW = 270,
  cardH = 360,
  cardY = -180;
function makeCover(cv, density = 2) {
  cv.width = cardW * density;
  cv.height = cardH * density;
  const c = cv.getContext("2d", { willReadFrequently: true });
  c.scale(density, density);
  const g = c.createLinearGradient(0, 24, 242, 345);
  g.addColorStop(0, "#ff3f98");
  g.addColorStop(0.48, "#ff7733");
  g.addColorStop(1, acid);
  c.fillStyle = g;
  c.fillRect(0, 0, cardW, cardH);
  for (let i = 0; i < 8600; i++) {
    c.fillStyle = i % 2 ? "#fff2" : "#0001";
    c.fillRect(seed(i) * 270, seed(i + 89) * 360, 1, 1);
  }
  blossom(c, 135, 139, 84, 0.19, "#111014", 0.34);
  word(c, "SCRATCH ME", 135, 279, 39, "#111014", "400 Poster", 230, -0.5);
  for (let x of [24, 246])
    for (let y of [24, 336]) blossom(c, x, y, 8, 0, "#141117");
  return c;
}
function scrape(c, x, y, X, Y, width) {
  c.globalCompositeOperation = "destination-out";
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
const partyColors = [pinkInk, acid, "#ff7135", "#00c2b9", "#fff"];
function celebrate(c, t, w, h) {
  if (t < 0 || t > 2.2) return;
  c.save();
  c.globalAlpha = clamp(2.2 - t);
  for (let i = 0; i < 44; i++) {
    const a = (TAU * i) / 44,
      r = (0.26 + seed(i) * 0.57) * Math.min(800, w),
      k = 1 - Math.exp(-3 * t);
    c.save();
    c.translate(
      Math.sin(a) * r * k,
      Math.cos(a) * r * k - 265 * t + 334 * t * t,
    );
    c.rotate(a + t * (6 + seed(i) * 10));
    c.fillStyle = partyColors[i % 5];
    c.fillRect(-5, -10, 10 * Math.cos(i + t * 8), 20);
    c.restore();
  }
  c.restore();
}
function personaScene(c, s, t, w, h, mode, fx) {
  const r = Math.hypot(w, h);
  c.save();
  c.rotate(t * 0.068);
  c.fillStyle = "#ff8a1833";
  for (let i = 0; i < 24; i++) {
    c.rotate(TAU / 24);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(r, 0);
    c.lineTo(r, r * 0.121);
    c.fill();
  }
  c.restore();
  word(c, "YOUR DETTY PERSONALITY", 0, -223, 14, "#0f0e10", "700 DM", 335, 1.9);
  c.fillStyle = "#111014";
  c.beginPath();
  c.roundRect(-135, cardY + 7, 270, 360, 18);
  c.fill();
  c.save();
  c.beginPath();
  c.roundRect(-135, cardY, 270, 360, 18);
  c.clip();
  c.fillRect(-135, cardY, 270, 360);
  blossom(c, 0, -126, 24, -0.2 + t * 0.42, acid, 0.37);
  const parts = s.title.split(" "),
    last = parts.pop();
  word(c, parts.join(" "), 0, -64, 40, pinkInk, "400 Poster", 244);
  word(c, last, 0, -18, 40, pinkInk, "400 Poster", 244);
  s.lines.forEach((l, i) =>
    word(c, l, 0, 39 + i * 22, 15, "#fff", "700 DM", 243),
  );
  for (let x of [-105, 105])
    for (let y of [-148, 148]) blossom(c, x, y, 7, 0.2, pinkInk);
  let since = mode === "live" ? fx : t - 1.54;
  if (mode === "gif" && since < 0.42) {
    const cv = document.createElement("canvas"),
      mask = makeCover(cv, 1),
      f = clamp((t - 0.25) / 1.34);
    for (let j = 0; j < f * 7; j++) {
      const a = j % 2 ? 260 : 10,
        b = 270 - a,
        y = 22 + j * 49,
        p = clamp(7 * f - j);
      scrape(mask, a, y, a + (b - a) * p, y + 40 * p, 51);
    }
    c.globalAlpha = clamp(1 - since / 0.42);
    c.drawImage(cv, -135, cardY);
  }
  c.restore();
  if (mode !== "live")
    word(
      c,
      mode === "gif" && since < 0 ? "Scratch to reveal" : "Called it.",
      0,
      228,
      22,
      "#111014",
      "700 DM",
    );
  if (mode !== "print") celebrate(c, since, w, h);
}
function fullScene(cv, s, t, mode = "print", fx = -1) {
  const live = mode === "live",
    c = cv.getContext("2d");
  const width = live ? cv.clientWidth : 390,
    height = live ? cv.clientHeight : (390 * 16) / 9;
  if (!width || !height) return;
  if (live) {
    const dpr = Math.min(
      2,
      devicePixelRatio || 1,
      Math.sqrt(2700000 / (width * height)),
    );
    const W = Math.round(width * dpr),
      H = Math.round(height * dpr);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
  }
  const factor = live
    ? Math.max(0.4, Math.min(1, (width - 22) / 344, (height - 166) / 506))
    : 1;
  const w = width / factor,
    h = height / factor;
  c.save();
  c.setTransform(
    cv.width / w,
    0,
    0,
    cv.height / h,
    cv.width / 2,
    cv.height / 2,
  );
  c.fillStyle = palette[s.kind][0];
  c.fillRect(-w / 2, -h / 2, w, h);
  if (s.kind === "mix") soundScene(c, s, t, w, h);
  if (s.kind === "clock") timeScene(c, s, t, w, h);
  if (s.kind === "persona") {
    personaScene(c, s, t, w, h, mode, fx);
    if (live) {
      const box = $("#foil");
      if (box) box.style.width = cardW * factor + "px";
      const hint = $("#scratchHint");
      if (hint) hint.style.top = "calc(50% + " + factor * 226 + "px)";
    }
  }
  if (live && s.kind === "clock") {
    const low = c.createLinearGradient(0, h / 2 - 88, 0, h / 2);
    low.addColorStop(0, "#070f2c00");
    low.addColorStop(0.58, "#070f2c66");
    low.addColorStop(1, "#070f2c25");
    c.fillStyle = low;
    c.fillRect(-w / 2, h / 2 - 88, w, 88);
  }
  if (!live) {
    const col = palette[s.kind][1];
    word(c, "DETTY", -147, -300, 21, col, "400 Poster");
    word(c, "Wrapped", -82, -299, 23, col, "700 Ink");
    word(c, "LAGOS  /  2026", 121, -300, 12, col, "400 Mono");
    word(
      c,
      "DD  /  " + String(s.num).padStart(2, "0"),
      195 - 48,
      301,
      12,
      col,
      "400 Mono",
    );
    word(c, s.label.toUpperCase(), -76, 301, 11, col, "400 Mono", 184);
  }
  c.restore();
}
function specialStill(cv, s) {
  fullScene(cv, s, s.kind === "clock" ? 5.8 : 1.79);
}
function vibrate(p) {
  try {
    navigator.vibrate?.(p);
  } catch {}
}
let scratchState;
function setupScratch() {
  const foil = $("#foil"),
    mask = makeCover(foil),
    hint = $("#scratchHint");
  const state = (scratchState = {
    open: false,
    stamp: 0,
    steps: 0,
    previous: null,
  });
  function reveal() {
    if (state.open || scratchState !== state) return;
    state.open = true;
    state.stamp = performance.now();
    state.previous = null;
    foil.classList.add("gone");
    hint.innerHTML = "<strong>Called it.</strong>";
    $("#moving").setAttribute(
      "aria-label",
      recap[index].title + ". " + recap[index].desc,
    );
    $("#nav [data-action=next]").disabled = false;
    vibrate([30, 40, 30]);
    started = state.stamp;
    elapsed = 0;
    if (paused) {
      const burst = (now) => {
        if (state !== scratchState || !paused) return;
        paintLive(now);
        if (!reduced && now - state.stamp < 2300)
          timer = requestAnimationFrame(burst);
      };
      timer = requestAnimationFrame(burst);
    }
  }
  $("#skipCard").onclick = reveal;
  function test() {
    const px = mask.getImageData(0, 0, foil.width, foil.height).data;
    let clear = 0;
    for (let j = 3; j < px.length; j += 4) if (px[j] < 128) clear++;
    if (clear > foil.width * foil.height * 0.45) reveal();
  }
  function rub(e) {
    if (state.open || state.id !== e.pointerId) return;
    const b = foil.getBoundingClientRect(),
      k = cardW / b.width,
      x = (e.clientX - b.left) * k,
      y = (e.clientY - b.top) * k;
    const a = state.previous || [x, y];
    scrape(mask, ...a, x, y, 44 * k);
    state.previous = [x, y];
    if (++state.steps % 6 === 0) {
      vibrate(6);
      test();
    }
  }
  foil.onpointerdown = (e) => {
    if (state.id != null || state.open) return;
    e.preventDefault();
    state.id = e.pointerId;
    foil.setPointerCapture(e.pointerId);
    rub(e);
  };
  foil.onpointermove = rub;
  foil.onlostpointercapture =
    foil.onpointercancel =
    foil.onpointerup =
      (e) => {
        if (e.pointerId === state.id) {
          state.id = null;
          state.previous = null;
          if (!state.open) test();
        }
      };
}
function gated() {
  return recap[index]?.kind === "persona" && !scratchState?.open;
}
function showSpecial(s, cv, now, age) {
  const end = specialTimes[s.kind],
    seconds = age / 1000;
  const t = reduced ? (s.kind === "clock" ? 5.6 : 1.77) : seconds;
  fullScene(
    cv,
    s,
    t,
    "live",
    !reduced && scratchState?.open ? (now - scratchState.stamp) / 1000 : -1,
  );
  progress.style.transform =
    "scaleX(" + (gated() ? 0 : clamp(seconds / end)) + ")";
}
