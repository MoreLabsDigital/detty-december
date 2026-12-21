// Each scene uses the same 540 × 960 coordinate space for playback, PNG, and GIF.
const artCache = new Map();
const waitingArt = [];
let loadingArt = 0;
function pump() {
  while (loadingArt < 4 && waitingArt.length) {
    const task = waitingArt.shift();
    loadingArt++;
    task().finally(() => {
      loadingArt--;
      pump();
    });
  }
}
function getPrint(id) {
  if (!artCache.has(id)) {
    const entry = { pic: null };
    artCache.set(id, entry);
    entry.ready = new Promise((resolve) => {
      waitingArt.push(async () => {
        const event = byId(id),
          pic = document.createElement("canvas");
        try {
          if (!event.image) throw Error();
          const response = await fetch(event.image, {
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(9500),
          });
          if (!response.ok) throw Error();
          const blob = await response.blob();
          if (blob.size > 18000000) throw Error();
          const im = await createImageBitmap(blob);
          const size = Math.min(
            1,
            (chosen.length > 40 ? 400 : 900) / Math.max(im.width, im.height),
          );
          pic.width = Math.max(1, Math.round(im.width * size));
          pic.height = Math.max(1, Math.round(im.height * size));
          pic.getContext("2d").drawImage(im, 0, 0, pic.width, pic.height);
          im.close();
        } catch {
          pic.width = 440;
          pic.height = 540;
          const c = pic.getContext("2d");
          c.fillStyle = "#17151b";
          c.fillRect(0, 0, 440, 540);
          blossom(c, 220, 126, 65, 0.2, "#ff388b");
          word(c, dayText(event.day), 220, 245, 27, "#d6ff33", "400 Mono");
          const text = event.title.split(" "),
            mid = Math.ceil(text.length / 2);
          word(
            c,
            text.slice(0, mid).join(" "),
            220,
            326,
            44,
            "#fff",
            "400 Poster",
            390,
          );
          word(
            c,
            text.slice(mid).join(" "),
            220,
            380,
            44,
            "#fff",
            "400 Poster",
            390,
          );
        }
        entry.pic = pic;
        resolve();
      });
      pump();
    });
  }
  return artCache.get(id).ready;
}
const loadFonts = () =>
  Promise.all(
    ["100px Poster", "700 66px Ink", "700 28px DM", "22px Mono", "24px DM"].map(
      (f) => document.fonts.load(f),
    ),
  );
const palette = {
  total: ["#ff75b8", "#171418", "#dcff34", "#fff8de"],
  first: ["#17151b", "#fff8e7", "#ff713d", "#ffbedb"],
  calendar: ["#bba7ff", "#171524", "#ddff41", "#ff68b9"],
  venue: ["#d8fb42", "#141611", "#fe775e", "#fff5e0"],
  clock: ["#070f2c", "#fff", "#ffdb21", "#ff8335"],
  mix: ["#09080c", "#fff", "#ff388b", "#c2ff36"],
  record: ["#1738ba", "#fff3d4", "#fd793f", "#b7fb48"],
  fave: ["#ff784c", "#1b1119", "#fff0cc", "#fb94da"],
  roll: ["#121716", "#f8f7dc", "#c6ff42", "#ff69bc"],
  persona: ["#ffdb21", "#111014", "#ff388b", "#c2ff36"],
  finale: ["#141415", "#fff7e4", "#ddff40", "#ff69b8"],
};
function inks(s) {
  const [a, b, c, d] = palette[s.kind];
  return [
    [a, b, c, d],
    ["#153e33", "#fff9d2", "#ffaecb", "#c7fe65"],
    ["#f4e7c4", "#231c1d", "#ff4929", "#83cfff"],
    ["#380d66", "#fff5e4", "#deff31", "#ef69ff"],
  ][s.mix || 0];
}
const TAU = 2 * Math.PI,
  wave = (x) => Math.sin(TAU * x),
  clamp = (x) => Math.min(1, Math.max(0, x));
const bounce = (x) => {
  x = clamp(x) - 1;
  return 1 + 2.6 * x * x * x + 1.6 * x * x;
};
function renderPrint(cv, s, t = 0, intro = 1, hit = 0, spin = 0) {
  if (specialTimes[s.kind]) return specialStill(cv, s);
  const c = cv.getContext("2d"),
    [bg, fg, hi, alt] = inks(s),
    dark = "#161517",
    paper = "#fffae6",
    pink = "#ff6db7";
  const sin = wave(t),
    cos = wave(t + 0.25),
    w = wave(2 * t),
    a = t * TAU;
  const entry = (delay = 0) => bounce((intro - delay) / (1 - delay));
  c.setTransform(cv.width / 540, 0, 0, cv.height / 960, 0, 0);
  c.globalAlpha = 1;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.imageSmoothingEnabled = true;
  function rect(x, y, width, height, color, r = 0) {
    c.fillStyle = color;
    if (!r) c.fillRect(x, y, width, height);
    else {
      c.beginPath();
      c.roundRect(x, y, width, height, r);
      c.fill();
    }
  }
  function circ(x, y, r, color, outline = 0) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (outline) {
      c.strokeStyle = color;
      c.lineWidth = outline;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function stroke(points, color, width = 3) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function at(x, y, angle, scale, draw) {
    if (scale <= 0.002) return;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    draw();
    c.restore();
  }
  function label(
    v,
    x,
    y,
    size,
    color = fg,
    max = 468,
    font = "Poster",
    align = "center",
  ) {
    c.font = size + "px " + font;
    if (font === "Ink" || font === "DM") c.font = "700 " + c.font;
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(String(v), x, y, max);
  }
  function note(v, y, size = 23, col = fg) {
    label(v, 270, y, size, col, 465, "DM");
  }
  function pen(v, y, size, col = hi, angle = -0.08, wide = 467) {
    at(270, y, angle, 1, () => {
      label(v, 0, 0, size, col, wide, "Ink");
      c.strokeStyle = col;
      c.lineWidth = 1.5;
      c.strokeText(v, 0, 0, wide);
    });
  }
  function big(v, y, size, col = fg, width = 474) {
    label(String(v).toUpperCase(), 270, y, size, col, width);
  }
  function split(v, y, size, col = fg) {
    const txt = v.toUpperCase(),
      parts = txt.split(" ");
    if (txt.length <= 15 || parts.length === 1) return big(txt, y, size, col);
    let best = 1;
    for (let i = 2; i < parts.length; i++)
      if (
        Math.abs(parts.slice(0, i).join(" ").length - txt.length / 2) <
        Math.abs(parts.slice(0, best).join(" ").length - txt.length / 2)
      )
        best = i;
    big(parts.slice(0, best).join(" "), y - size * 0.39, size * 0.78, col);
    big(parts.slice(best).join(" "), y + size * 0.45, size * 0.78, col);
  }
  function flare(x, y, r, n, angle, col, depth = 0.68) {
    at(x, y, angle, 1, () => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < n * 2; i++) {
        let rad = i % 2 ? r * depth : r;
        c.lineTo(
          rad * Math.cos((i * Math.PI) / n),
          rad * Math.sin((i * Math.PI) / n),
        );
      }
      c.closePath();
      c.fill();
    });
  }
  function checks(y, co = fg, base = bg, offset = 0, unit = 20) {
    for (let i = -2; i < 540 / unit + 3; i++) {
      rect(i * unit + offset, y, unit + 0.1, unit, i % 2 ? co : base);
      rect(i * unit + offset, y + unit, unit + 0.1, unit, i % 2 ? base : co);
    }
  }
  function spark(x, y, r, col = hi, phase = 0) {
    flare(
      x,
      y,
      r * (1 + 0.16 * wave(2 * t + phase)),
      4,
      a / 4 + phase,
      col,
      0.22,
    );
  }
  function photo(id, x, y, width, height, angle = 0, frame = 6) {
    if (!id) return;
    const im = artCache.get(id)?.pic;
    at(x, y, angle, 1, () => {
      if (!im) {
        rect(-width * 0.45, -height * 0.4, width * 0.9, height * 0.8, paper);
        label(byId(id).title, 0, 0, 21, dark, width * 0.82);
        return;
      }
      const fit = Math.min(width / im.width, height / im.height),
        pw = im.width * fit,
        ph = im.height * fit;
      rect(
        -pw / 2 - frame + 5,
        -ph / 2 - frame + 8,
        pw + 2 * frame,
        ph + 2 * frame,
        "#0007",
      );
      rect(
        -pw / 2 - frame,
        -ph / 2 - frame,
        pw + 2 * frame,
        ph + 2 * frame,
        paper,
      );
      c.drawImage(im, -pw / 2, -ph / 2, pw, ph);
    });
  }
  function spread(ids, y, width, height) {
    const first = ids[0];
    if (ids.length >= 2)
      photo(ids[1], 135, y + 3, width * 0.78, height * 0.82, -0.235);
    if (ids.length >= 3)
      photo(ids[2], 405, y - 8, width * 0.78, height * 0.82, 0.23);
    if (ids.length === 2) photo(first, 348, y, width, height, 0.09);
    else photo(first, 270, y, width, height, -0.045);
  }
  function grin(x, y, r, tilt) {
    at(x, y, tilt, r / 100, () => {
      circ(0, 0, 96, hi);
      circ(0, 0, 96, dark, 6);
      for (let n of [-1, 1]) {
        let h = n === 1 && cos > 0.84 ? 10 : 44;
        rect(n * 29 - 8, -25 - h / 2, 16, h, dark, 8);
      }
      c.beginPath();
      c.moveTo(-57, 10);
      c.bezierCurveTo(-42, 78, 37, 78, 57, 10);
      c.strokeStyle = dark;
      c.lineWidth = 8;
      c.stroke();
      stroke(
        [
          [-63, 15],
          [-49, 7],
        ],
        dark,
        6,
      );
      stroke(
        [
          [49, 7],
          [63, 15],
        ],
        dark,
        6,
      );
    });
  }
  function rule(y) {
    rect(36, y, 468, 2, fg);
  }
  function pair(key, value, y, size = 23) {
    rule(y - 28);
    label(key, 38, y, size, fg, 275, "DM", "left");
    label(value, 502, y, size, fg, 170, "Mono", "right");
  }
  function ticker(y, angle, text, box, ink, dir = 1) {
    at(270, y, angle, 1, () => {
      rect(-360, -21, 720, 42, box);
      c.font = "21px Mono";
      let width = c.measureText(text).width;
      for (
        let i = -Math.ceil(370 / width) - 1;
        i <= Math.ceil(370 / width) + 1;
        i++
      )
        label(text, (i - dir * t) * width, 0, 21, ink, width, "Mono");
    });
  }
  function strips(cx, cy, n, rad, col, rotation, alpha = 0.15) {
    c.save();
    c.globalAlpha *= alpha;
    at(cx, cy, rotation, 1, () => {
      for (let i = 0; i < n; i++) {
        c.rotate(TAU / n);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(rad, (-rad * Math.PI) / (2 * n));
        c.lineTo(rad, (rad * Math.PI) / (2 * n));
        c.fillStyle = col;
        c.fill();
      }
    });
    c.restore();
  }
  function party(n, amount) {
    for (let i = 0; i < n; i++) {
      let p = (t + i * 0.373) % 1;
      at(
        (i * 138.9 + 39 * wave(p + i * 0.67)) % 570,
        p * 1050 - 42,
        a + i,
        amount,
        () => rect(-4, -11, 8, 22, [fg, hi, alt][i % 3]),
      );
    }
  }
  function sub(v, y = 126) {
    label(v.toUpperCase(), 270, y, 21, fg, 466, "Mono");
  }
  rect(0, 0, 540, 960, bg);
  switch (s.kind) {
    case "total": {
      strips(270, 359, 21, 890, fg, a / 21, 0.095);
      const number =
        intro < 0.83
          ? Math.max(1, Math.round(s.count * (1 - (1 - intro / 0.83) ** 3)))
          : s.count;
      sub("How outside was I?");
      at(
        270,
        335,
        -0.055 + 0.02 * sin,
        entry() * (1 + 0.035 * w + 0.08 * hit),
        () => {
          label(number, 10, 14, 288, dark, 480);
          label(number, 0, 0, 288, hi, 480);
        },
      );
      at(270, 519, -0.065, entry(0.18), () => {
        rect(-215, -52, 430, 103, fg, 6);
        label(s.title.toUpperCase(), 0, 6, 76, bg, 373);
      });
      spread(s.photos, 699, 174, 205);
      spark(61, 325, 46, paper);
      spark(465, 220, 34, paper, 0.24);
      grin(425, 579, 57, 0.28 + 0.14 * cos);
      note(s.desc, 848, 23);
      break;
    }
    case "first": {
      checks(98, hi, bg, 40 * t);
      at(270, 448, -0.038, 0.89, () => {
        c.save();
        c.beginPath();
        c.rect(-235, -286, 470, 590 * clamp(intro * 1.45));
        c.clip();
        rect(-216, -281, 432, 574, paper, 12);
        label("ADMIT ONE", -48, -244, 22, dark, 240, "Mono");
        photo(s.photos[0], 0, -31, 371, 350, 0.012, 3);
        for (let i = -1; i <= 1; i += 2) circ(217 * i, 166, 16, bg);
        for (let i = -196; i < 196; i += 14) rect(i, 166, 7, 2, dark);
        for (let i = 0; i < 85; i++)
          rect(-189 + i * 4.45, 195, i % 7 < 2 ? 3.9 : (i % 3) + 1, 49, dark);
        rect(-191 + 376 * (1 - Math.abs(2 * t - 1)), 190, 4, 59, "#fc3732");
        c.restore();
      });
      at(418, 251, 0.19, entry(0.46) * (1 + 0.09 * hit), () => {
        circ(0, 0, 75, hi);
        circ(0, 0, 68, dark, 2);
        label("DEC", 0, -31, 17, dark, 95, "Mono");
        label(String(s.day).padStart(2, "0"), 0, 12, 66, dark, 99);
      });
      if (s.stamped)
        at(145, 590, -0.27, 1, () => {
          rect(-91, -35, 182, 70, "#ff582c", 6);
          rect(-87, -31, 174, 62, dark, 5);
          label("I WAS HERE", 0, 0, 35, hi, 155);
        });
      pen("First night out", 166, 68, hi, -0.055);
      split(s.title, 790, 59);
      note(s.desc, 859, 21);
      break;
    }
    case "calendar": {
      big(s.title, 209 + 55 * (1 - entry()), 138);
      pen("in a row", 281, 69, fg, -0.11, 374);
      at(270, 522, -0.045, 1, () => {
        rect(-238, -187, 476, 375, fg, 19);
        ["M", "T", "W", "T", "F", "S", "S"].forEach((v, i) =>
          label(v, -192 + i * 64, -149, 21, bg, 40, "Mono"),
        );
        for (let i = 1; i <= 31; i++) {
          const x = -192 + (i % 7) * 64,
            y = -90 + Math.floor(i / 7) * 59,
            idx = s.days.indexOf(i);
          if (idx >= 0) {
            let sc =
              bounce((intro - (0.48 * idx) / s.days.length) * 2.3) *
              (1 +
                0.14 * Math.pow(Math.max(0, wave(t - idx / s.days.length)), 8) +
                0.08 * hit);
            at(x, y, i * 0.37, sc, () => {
              circ(0, 0, 26, idx % 2 ? alt : hi);
              circ(2, -1, 28, idx % 2 ? alt : hi, 2);
            });
          }
          label(i, x, y, 27, idx >= 0 ? dark : bg, 46);
        }
      });
      pair(...s.rows[0], 783);
      pair(...s.rows[1], 841);
      break;
    }
    case "record": {
      strips(297, 441, 27, 780, fg, -a / 27, 0.115);
      pen("On heavy rotation", 162, 57, fg, -0.07, 426);
      const cx = s.photos.length ? 302 : 270;
      at(cx, 432, a + spin, entry() * (1 + 0.05 * hit), () => {
        circ(0, 0, 215, dark);
        for (let j = 81; j <= 209; j += 5) circ(0, 0, j, "#3c393e", 1.5);
        for (let i = 0; i < 2; i++) {
          c.rotate(Math.PI);
          for (let j = 0; j < 26; j++) {
            c.beginPath();
            c.arc(0, 0, 83 + j * 5, -0.32, 0.32);
            c.strokeStyle = "#aeacb34a";
            c.lineWidth = 3;
            c.stroke();
          }
        }
        circ(0, 0, 78, hi);
        circ(0, 0, 70, dark, 1.6);
        circ(0, 0, 9, fg);
        label("DETTY", 0, -37, 27, dark, 94);
        label("SIDE A", 0, 36, 15, dark, 100, "Mono");
      });
      if (s.photos.length) photo(s.photos[0], 149, 517, 210, 267, -0.18);
      spark(475, 284, 43, alt);
      spark(78, 290, 29, alt, 0.25);
      split(s.title, 758, 109);
      sub("My artist of December", 858);
      break;
    }
    case "fave": {
      strips(270, 461, 18, 800, fg, a / 18, 0.12);
      big("RUN IT", 203, 128);
      pen("back!", 271, 99, hi, -0.14, 346);
      flare(270, 516, 238, 18, a / 18, hi, 0.81);
      photo(s.photos[0], 270, 511, 315, 352, 0.055);
      for (let i = 0; i < 3; i++) {
        c.globalAlpha = 0.3 + 0.7 * (0.5 + 0.5 * wave(t * 2 + i / 3));
        at(462 - i * 38, 649, 0, 1, () => {
          c.beginPath();
          c.moveTo(-25, 0);
          c.lineTo(11, -26);
          c.lineTo(11, 26);
          c.fillStyle = fg;
          c.fill();
        });
      }
      c.globalAlpha = 1;
      split(s.title, 793, 65);
      note(s.desc, 862, 21);
      break;
    }
    case "roll": {
      const pics = s.photos,
        lim = pics.length;
      big("CAMERA ROLL", 188, 91);
      for (let row = 0; row < 2; row++) {
        at(270, 400 + row * 258, row ? 0.066 : -0.066, 1, () => {
          rect(-420, -122, 840, 244, paper);
          for (let i = -21; i <= 20; i++)
            for (let side of [-1, 1])
              rect(
                i * 19 - 4 + (row ? 1 : -1) * 38 * t,
                side * 110 - 5,
                11,
                10,
                dark,
                1,
              );
          let cut = Math.min(lim - 1, Math.floor(t * lim));
          for (let k = -1; k <= 1; k++) {
            const img = pics[(cut + lim + k + row * 3) % lim];
            rect(k * 182 - 88, -95, 176, 190, dark);
            photo(img, k * 182, 0, 160, 176, 0, 0);
          }
          rect(-91, -101, 182, 202, "#ffffff00");
          c.strokeStyle = hi;
          c.lineWidth = 5;
          c.strokeRect(-91, -101, 182, 202);
        });
      }
      pen("Outside, on film.", 830, 55, hi, -0.065 + 0.045 * sin);
      break;
    }
    case "finale": {
      c.save();
      c.beginPath();
      c.rect(0, 0, 540, 580);
      c.clip();
      party(28, 1);
      c.restore();
      big("DETTY DECEMBER", 184, 83);
      pen("Wrapped", 234, 104, alt, -0.077, 382);
      spread(s.photos, 445, 226, 256);
      spark(50, 330, 36, hi);
      spark(460, 550, 49, hi, 0.2);
      big(s.title, 628, 64, hi);
      s.rows.forEach(([k, v], i) => {
        let y = 711 + i * 47;
        rect(35, y - 22, 470, 1, fg);
        label(k, 38, y, 19, fg, 220, "DM", "left");
        label(v, 502, y, 20, fg, 232, "Mono", "right");
      });
      break;
    }
  }
  if (hit > 0) {
    c.globalAlpha = hit;
    party(46, 1.3);
    c.globalAlpha = 1;
  }
  rect(0, 0, 540, 86, bg);
  rect(0, 889, 540, 71, bg);
  label("DETTY", 35, 57, 30, fg, 104, "Poster", "left");
  label("Wrapped", 149, 58, 32, fg, 111, "Ink");
  label("LAGOS   /   2026", 505, 58, 17, fg, 254, "Mono", "right");
  rule(89);
  rule(889);
  label(s.label.toUpperCase(), 35, 919, 17, fg, 377, "Mono", "left");
  label(
    "DD  /  " + String(s.num).padStart(2, "0"),
    505,
    919,
    16,
    fg,
    105,
    "Mono",
    "right",
  );
}
