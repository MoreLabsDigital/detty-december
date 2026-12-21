const $ = (s) => document.querySelector(s),
  panel = $("#panel"),
  shell = $("#shell");
const svg = (d, box = "0 0 24 24", attr = "") =>
  '<svg width="20" height="20" viewBox="' +
  box +
  '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" ' +
  attr +
  ">" +
  d +
  "</svg>";
const icon = {
  play: svg('<path d="M5 3 20 12 5 21Z" fill="currentColor"/>'),
  pause: svg('<path d="M8 4V20 M16 4V20" stroke-width="4"/>'),
  close: svg('<path d="M6 6 18 18 M18 6 6 18"/>'),
  prev: svg('<path d="M15 5 8 12 15 19"/>'),
  next: svg('<path d="M9 5 16 12 9 19"/>'),
  edit: svg('<path d="M4 16 16 4q2 -2 4 0t0 4L8 20l-5 1zM14 6l4 4"/>'),
  share: svg('<path d="M4 12v8h16v-8 M12 15V3 M7 8l5-5 5 5"/>'),
  star: svg(
    '<path stroke-width="3.4" d="M12 2V22 M2 12H22 M5 5 19 19 M5 19 19 5"/>',
  ),
  smile: svg(
    '<circle cx="50" cy="50" r="48" fill="#ffda43" stroke="#141414" stroke-width="3"/><g stroke="#151515"><path d="M35 27v14 M62 27v14" stroke-width="8"/><path d="M19 53C30 91 73 93 82 48M14 56l11-5M76 46l11 4" stroke-width="5"/></g>',
    "0 0 100 100",
  ),
  spot: svg(
    '<circle cx="12" cy="12" r="12" fill="#1ed760" stroke="none"/><path stroke="#161616" stroke-width="2" d="M5 9Q13 6 20 10M6 12.7Q12 10.5 18.5 14M7 16Q12 14 17 17"/>',
  ),
};
const sun = () => {
  let points = Array.from({ length: 36 }, (_, i) => {
    const r = i % 2 ? 39 : 50,
      t = (i * Math.PI) / 18;
    return 50 + r * Math.cos(t) + "," + (50 + r * Math.sin(t));
  });
  return svg(
    '<polygon points="' +
      points.join(" ") +
      '" fill="currentColor" stroke="none"/>',
    "0 0 100 100",
  );
};
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (l) => "&#" + l.charCodeAt(0) + ";");
const byId = (id) => events.find((e) => e.id === id);
const flyer = (id, cls = "") =>
  '<figure class="flyer ' + cls + '">' + coverArt(byId(id)) + "</figure>";
const stamp = '<div class="sticker">' + icon.smile + "</div>";
const scribble = (cls, d) =>
  '<div class="scribble ' +
  cls +
  '">' +
  svg('<path d="' + d + '" stroke-width="4"/>', "0 0 100 90") +
  "</div>";
const burst = '<div class="sun">' + sun() + "</div>";
let chosen = [],
  artist = "",
  fave,
  draft,
  artistDraft,
  recap = [],
  stats = {},
  index = -1,
  paused = false;
let started = 0,
  elapsed = 0,
  duration = 5800,
  timer,
  ctx,
  beat,
  muted = true,
  progress,
  wasPlaying = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function home() {
  if (!events.length) return;
  $(".brand").setAttribute("aria-label", "Back to Detty December");
  const ids = coverIds();
  scratchState = null;
  ready = false;
  serial++;
  $("#extras").hidden = true;
  $("#extras").replaceChildren();
  cancelAnimationFrame(timer);
  index = -1;
  shell.className = "";
  shell.removeAttribute("style");
  $("#nav").replaceChildren();
  $("#nav").hidden = $("#pause").hidden = $("#close").hidden = true;
  $("#progress").innerHTML = "";
  $("#scene").innerHTML = `<section class="cover">
 <div class="stack">${flyer(ids[0], "a taped")}${flyer(ids[1], "b")}${flyer(ids[2], "c taped")}${flyer(ids[3], "d")}
 ${scribble("loop", "M-3 67 C105 78 92 9 45 36 S24 99 95 36 M78 35 L97 31 94 50")}
 ${scribble("orbit", "M102 30 Q54 10 15 53 T72 58 Q100 41 95 33 Q83 16 16 61")}
 ${scribble("bits", "M65 32 82 13 M50 40 39 5 M66 51 97 49")}
 ${scribble("sparkle", "M45 5 Q43 42 7 45 Q44 46 47 83 Q52 43 85 42 Q50 41 45 5Z")}
 <div class="stamp">${icon.smile}</div></div>
 <div class="coverMain">
 <p class="eyebrow place">${icon.star} Lagos, Nigeria ${icon.star}</p>
 <h1><span class="headline">Detty</span> <span class="headline">December</span>
 <span class="year">${sun()}<b>’26</b></span>
 <span class="script">Wrapped${svg('<path d="M4 26Q154 -2 303 17Q143 9 32 33" stroke-width="4"/>', "0 0 310 40")}</span></h1>
 <div class="start"><button class="prime" data-action="play">${icon.play}${confirmed ? "Play my Wrapped" : "Build my Wrapped"}</button>
 <button class="link" data-action="${confirmed ? "edit" : "exit"}">${confirmed ? icon.edit + " Edit my picks" : "Back to events"}</button></div></div>
 <span class="corner">${confirmed ? plural(chosen.length, "event") + " selected" : planned.length ? plural(planned.length, "plan") + " to review" : "Your nights. Your story."}</span>
 </section>`;
  syncAudio();
}
const plural = (n, s) => n + " " + s + (n === 1 ? "" : "s");
const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayText = (n) =>
  daysOfWeek[new Date(2026, 11, n).getDay()] + " " + n + " Dec";
function rank(vals) {
  let counts = {};
  for (let v of vals.filter(Boolean)) counts[v] = (counts[v] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}
const mixes = {};
function make() {
  const old = recap;
  const group = events.filter((e) => chosen.includes(e.id)),
    n = group.length,
    first = group[0],
    last = group.at(-1);
  const days = [...new Set(group.map((e) => e.day))],
    d = days.length,
    venues = rank(group.map((e) => e.venue));
  let streak = 1,
    run = 1;
  for (let j = 1; j < d; j++) {
    run = days[j] === days[j - 1] + 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
  }
  const weekend = days.filter((i) =>
    [0, 5, 6].includes(new Date(2026, 11, i).getDay()),
  ).length;
  const types = rank(group.map((e) => e.category));
  const persona = choosePersona(n, d, streak, types);
  const favorite = byId(fave) || last;
  const covers = [
    ...new Set([favorite.id, last.id, first.id, ...chosen]),
  ].slice(0, 3);
  const act = group.find((e) =>
    e.title.toLowerCase().includes(artist.toLowerCase()),
  );
  stats = {
    n,
    d,
    streak,
    artist,
    venues: venues.length,
    persona: persona[0],
    favorite,
    covers,
  };
  recap = [];
  const add = (kind, label, title, desc, photos, headline, hint, props = {}) =>
    recap.push({
      num: recap.length + 1,
      mix: mixes[kind] || 0,
      kind,
      label,
      title,
      desc,
      photos,
      headline,
      hint,
      ...props,
    });
  add(
    "total",
    "December in numbers",
    n === 1 ? "Event" : "Events",
    plural(d, "day") +
      " outside. " +
      (venues.length
        ? plural(venues.length, "venue") + " on the map."
        : "One city, all yours."),
    covers,
    "You showed up.",
    "Drop confetti",
    { count: n },
  );
  add(
    "first",
    "Where it started",
    first.title,
    dayText(first.day) + (first.venue ? "  ·  " + first.venue : ""),
    [first.id],
    "The first “I’m on my way.”",
    "Stamp ticket",
    { day: first.day },
  );
  add(
    "calendar",
    "My December streak",
    plural(streak, "day"),
    streak === 1
      ? "A little recovery time between outings."
      : "Back to back. Even the group chat needed a break.",
    [],
    "Sleep? In December?",
    "Replay streak",
    {
      days,
      rows: [
        ["Days out", d],
        ["Fri – Sun", weekend],
      ],
    },
  );
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(answers.time)) {
    const [h, m] = answers.time.split(":").map(Number),
      total = h * 60 + m;
    const cnt = Number(answers.sunrise);
    const clockLines = cnt
      ? [
          "The sun came up before you",
          "went home. " +
            (cnt === 2 ? "Twice." : cnt === 1 ? "Once." : cnt + " times."),
        ]
      : ["One last song.", "Then it was time to go."];
    const suffix = h >= 12 ? "PM" : "AM";
    add(
      "clock",
      "Latest home time",
      (h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + suffix,
      clockLines.join(" "),
      [],
      "Latest home time.",
      "Replay clock",
      { suffix, total, clockLines },
    );
  }
  const genre =
    genres.includes(answers.genre) && answers.genre !== "Other"
      ? answers.genre
      : "";
  const hits = answers.hits;
  const lines =
    genre && hits !== "" && +hits > 0
      ? [
          hits +
            " of your " +
            plural(d, "night") +
            (genre === "Amapiano"
              ? " ended with a log drum."
              : " ended on this sound."),
          "You never stood a chance.",
        ]
      : genre
        ? ["The sound you picked for December.", "One more song, abeg."]
        : [
            plural(types[0][1], "event") + " in your top category.",
            "You knew what you came for.",
          ];
  add(
    "mix",
    genre ? "Sound of December" : "My top scene",
    (genre || types[0][0]) + ".",
    lines.join(" "),
    [],
    "The sound of your December",
    "Drop the bass",
    { lines, genre },
  );
  add(
    "record",
    "Artist of December",
    artist,
    "Your pick for the sound of December. Drag the record to scratch it.",
    act ? [act.id] : [],
    "On heavy rotation.",
    "Spin vinyl",
    { artist: true },
  );
  add(
    "fave",
    "One I’d run back",
    favorite.title,
    dayText(favorite.day) + (favorite.venue ? "  ·  " + favorite.venue : ""),
    [favorite.id],
    "One more time.",
    "Rewind",
    { favorite: true },
  );
  add(
    "roll",
    "My flyer roll",
    plural(n, "event"),
    "Your nights, frame by frame. Shuffle the order for a new cut.",
    [...chosen],
    "Look who was outside.",
    "Shuffle film",
  );
  add(
    "persona",
    "My Detty personality",
    persona[0],
    persona[1].join(" "),
    [],
    "The verdict is in.",
    "Make it rain",
    { lines: persona[1] },
  );
  add(
    "finale",
    "My December ’26",
    persona[0],
    plural(n, "event") +
      ". " +
      plural(d, "day") +
      " outside. One December worth replaying.",
    covers,
    "That’s a wrap.",
    "Celebrate",
    {
      rows: [
        ["Events", n],
        ["Days outside", d],
        ["Longest streak", plural(streak, "day")],
        ["Artist of December", artist],
      ],
      final: true,
    },
  );
  const oldFirst = old.find((r) => r.kind === "first"),
    oldRoll = old.find((r) => r.kind === "roll");
  if (oldFirst?.stamped && oldFirst.photos[0] === first.id)
    recap[1].stamped = true;
  if (
    oldRoll?.photos.length === n &&
    chosen.every((id) => oldRoll.photos.includes(id))
  )
    recap.find((r) => r.kind === "roll").photos = oldRoll.photos.slice();
}
let effectAt = -1e6,
  spinAngle = 0,
  scrub = null,
  serial = 0,
  ready = false;
const transitions = {
  total: "punch",
  first: "tear",
  calendar: "stair",
  record: "record",
  fave: "backspin",
  roll: "filmstrip",
  finale: "final",
};
const playGlyph =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2A10 10 0 0 1 12 22Z" fill="currentColor"/></svg>';
function colors(s) {
  const [bg, ink, accent] = inks(s);
  Object.entries({ bg, ink, accent }).forEach(([k, v]) =>
    shell.style.setProperty("--" + k, v),
  );
}
function story(i) {
  if (i < 0 || i >= recap.length) return;
  $(".brand").setAttribute("aria-label", "Wrapped home");
  cancelAnimationFrame(timer);
  index = i;
  const id = ++serial,
    s = recap[i],
    special = !!specialTimes[s.kind];
  scratchState = null;
  effectAt = -1e6;
  spinAngle = 0;
  scrub = null;
  ready = false;
  shell.className =
    "playing style-" +
    s.kind +
    (special ? " fullscreen" : "") +
    (s.final ? " final" : "");
  colors(s);
  $("#nav").hidden =
    $("#close").hidden =
    $("#pause").hidden =
    $("#extras").hidden =
      false;
  $("#close").innerHTML = icon.close;
  const link = /^[a-zA-Z0-9]{22}$/.test(answers.spotifyId)
    ? "https://open.spotify.com/artist/" + answers.spotifyId
    : "https://open.spotify.com/search/" +
      encodeURIComponent(artist) +
      "/artists";
  const extra = s.artist
    ? '<button class="under" data-action="artist">Change artist</button><a class="under" href="' +
      link +
      '" target="_blank" rel="noopener noreferrer">' +
      icon.spot +
      "Spotify</a>"
    : s.favorite
      ? '<button class="under" data-action="favorite">Change favourite</button>'
      : "";
  if (!special) {
    $("#scene").innerHTML = `<section class="stage ${transitions[s.kind]}">
 <div class="backbeat"></div>
 <div class="lead"><div class="eyebrow">${icon.star}${esc(s.label)}</div>
 <h2>${esc(s.headline)}</h2><p>${esc(s.desc)}</p>
 <div class="stage-buttons"><button class="solid" data-action="${s.final ? "share" : "hit"}">${s.final ? icon.share + "Share my Wrapped" : icon.star + esc(s.hint)}</button>
 <button class="quiet" data-action="remix">${playGlyph}Remix</button></div>
 <div class="links">${extra}</div></div>
 <div class="poster-space"><div class="mount"><canvas id="moving" width="810" height="1440" role="img" aria-label="${esc([s.label, s.count, s.title, s.desc, ...(s.rows || []).flat()].filter(Boolean).join(". "))}"></canvas></div></div>
 </section>`;
    $("#extras").innerHTML =
      `<button data-action="hit">${icon.star}${s.hint}</button><button aria-label="Remix" title="Remix" data-action="remix">${playGlyph}Remix</button>${extra}`;
  }
  $("#nav").innerHTML =
    `<button class="edit" data-action="edit">Edit picks</button>
 <button class="control" data-action="prev" aria-label="Previous story" ${i === 0 ? "disabled" : ""}>${icon.prev}</button>
 <span class="counter">${i + 1} / ${recap.length}</span>
 <button class="control" data-action="${s.final ? "play" : "next"}" aria-label="${s.final ? "Replay" : "Next story"}">${s.final ? icon.play : icon.next}</button>
 <button class="quiet" data-action="share">${icon.share} Share</button>`;
  $("#progress").innerHTML = recap
    .map(
      (r, j) =>
        '<button data-action="seek" data-index="' +
        j +
        '" aria-label="Go to ' +
        esc(r.label) +
        '"><i style="transform:scaleX(' +
        (j < i || s.final ? 1 : 0) +
        ')"></i></button>',
    )
    .join("");
  progress = $("#progress").children[i].firstChild;
  elapsed = 0;
  duration = s.artist ? 10000 : 8000;
  if (special) {
    $("#extras").hidden = true;
    $("#extras").replaceChildren();
    $("#scene").innerHTML = `<section class="immersive">
    <canvas id="moving" role="img" aria-label="${esc(s.kind === "persona" ? "Scratch to reveal your Detty personality" : s.title + " " + s.desc)}"></canvas>
    ${s.kind === "persona" ? '<canvas id="foil" aria-label="Scratch me"></canvas><div id="scratchHint"><span>Scratch to reveal</span><button class="under" id="skipCard">Just show me</button></div>' : ""}
  </section>`;
    if (s.kind === "persona") {
      setupScratch();
      $("#nav [data-action=next]").disabled = true;
    }
    duration = specialTimes[s.kind] * 1000;
  }
  const cv = $("#moving");
  cv.addEventListener("pointerdown", (e) => {
    if (!s.artist) return;
    cv.setPointerCapture(e.pointerId);
    scrub = { x: e.clientX, y: e.clientY, angle: spinAngle };
    cv.classList.add("scratching");
  });
  cv.onpointermove = (e) => {
    if (!scrub) return;
    spinAngle =
      scrub.angle + (e.clientX - scrub.x + e.clientY - scrub.y) * 0.035;
    if (paused) paintLive(performance.now());
  };
  cv.onpointerup = (e) => {
    if (!scrub) return;
    cv.classList.remove("scratching");
    if (Math.hypot(e.clientX - scrub.x, e.clientY - scrub.y) < 10) trigger();
    scrub = null;
  };
  cv.onpointercancel = () => {
    scrub = null;
    cv.classList.remove("scratching");
  };
  cv.onclick = () => {
    if (!s.artist && performance.now() - lastSwipe > 250) {
      if (special) {
        if (s.kind !== "persona") {
          elapsed = 0;
          started = performance.now();
          setPause(false);
        }
      } else trigger();
    }
  };
  setPause(paused);
  Promise.all([loadFonts(), ...s.photos.map(getPrint)]).then(() => {
    if (id !== serial || index !== i) return;
    ready = true;
    started = performance.now();
    $(".stage")?.classList.add("loaded");
    paintLive(started);
    if (!paused) timer = requestAnimationFrame(frame);
    for (const item of recap[i + 1]?.photos || []) getPrint(item);
  });
}
function paintLive(now) {
  if (!ready || index < 0) return;
  const s = recap[index],
    age = elapsed + (paused ? 0 : Math.max(0, now - started)),
    z = clamp((now - effectAt) / 1100);
  if (specialTimes[s.kind]) return showSpecial(s, $("#moving"), now, age);
  let hit = 1 - z,
    turn = spinAngle,
    clock = age;
  if (s.kind === "record") turn += TAU * 2 * (1 - z) ** 3;
  if (s.kind === "fave") clock += 6400 * (1 - z) ** 2;

  const intro = paused || reduced ? 1 : clamp(age / 930);
  const t = reduced
    ? 0.16
    : (clock % (s.kind === "roll" ? 6400 : 3200)) /
      (s.kind === "roll" ? 6400 : 3200);
  renderPrint($("#moving"), s, t, intro, hit, turn);
  progress.style.transform =
    "scaleX(" + (s.final ? 1 : clamp(age / duration)) + ")";
}
function frame(now) {
  if (!ready || paused || index < 0) return;
  if (elapsed + now - started >= duration && !recap[index].final && !gated()) {
    story(index + 1);
    return;
  }
  paintLive(now);
  timer = requestAnimationFrame(frame);
}
function setPause(stop) {
  if (index < 0) return;
  const now = performance.now();
  if (!paused && ready) elapsed += Math.max(0, now - started);
  paused = stop;
  started = now;
  shell.classList.toggle("paused", stop);
  $("#pause").innerHTML = paused ? icon.play : icon.pause;
  $("#pause").setAttribute("aria-label", paused ? "Resume" : "Pause");
  cancelAnimationFrame(timer);
  if (ready) {
    paintLive(now);
    if (!paused) timer = requestAnimationFrame(frame);
  }
  syncAudio();
}
function flourish() {
  if (reduced) return;
  const area = $(".stage");
  for (let j = 0; j < 32; j++) {
    const el = document.createElement("i");
    el.className = "spray";
    el.style.background = [
      "#ff6cb2",
      "#d7ff3d",
      "#4d86ff",
      "#ff762e",
      "#fff8de",
    ][j % 5];
    area.append(el);
    const x = Math.cos(j * 2.4) * (12 + Math.random() * 42),
      y = Math.sin(j * 2.4) * 47;
    el.animate(
      [
        { transform: "translate(0) rotate(0)" },
        {
          transform: "translate(" + x + "vw," + (y - 20) + "vh) rotate(320deg)",
          offset: 0.6,
        },
        {
          opacity: 0,
          transform:
            "translate(" + x * 1.3 + "vw," + (y + 22) + "vh) rotate(570deg)",
        },
      ],
      { duration: 740 + Math.random() * 570, easing: "ease-out" },
    ).onfinish = () => el.remove();
  }
}
function trigger() {
  if (index < 0 || !ready) return;
  const s = recap[index],
    now = performance.now();
  if (s.kind === "roll") {
    for (let k = s.photos.length - 1; k > 0; k--) {
      let j = Math.floor(Math.random() * (k + 1));
      [s.photos[j], s.photos[k]] = [s.photos[k], s.photos[j]];
    }
  }
  if (!paused) {
    elapsed = ["first", "calendar", "venue"].includes(s.kind)
      ? 0
      : Math.min(2000, elapsed + now - started);
    started = now;
  }
  effectAt = now;
  if (!reduced) {
    const el = $(".mount");
    const frames = {
      first: [
        "scale(1)",
        "scale(1.11) rotate(-3deg)",
        "scale(.97)",
        "scale(1)",
      ],
      venue: [
        "translateY(0)",
        "translateY(-9%)",
        "translateY(0)",
        "translateY(-3%)",
        "translateY(0)",
      ],
      fave: ["rotateY(0deg)", "rotateY(-360deg)"],
      mix: ["scale(1)", "scale(1.11)", "scale(1)", "scale(1.06)", "scale(1)"],
    }[s.kind];
    if (frames)
      el.animate(
        frames.map((transform) => ({ transform })),
        { duration: 640, easing: "ease-out" },
      );
    else if (!["calendar", "record"].includes(s.kind)) flourish();
  }
  if (s.kind === "first") s.stamped = true;
  if (paused) {
    cancelAnimationFrame(timer);
    const id = serial;
    const pulse = (time) => {
      if (!paused || serial !== id || panel.open) return;
      const z = clamp((time - now) / 1100);
      if (z === 1 || reduced) {
        paintLive(now + 1100);
        return;
      }
      const intro = ["first", "calendar", "venue"].includes(s.kind)
        ? clamp(z * 1.28)
        : 1;
      renderPrint(
        $("#moving"),
        s,
        (elapsed / 3200 + (s.kind === "fave" ? -z : z)) % 1,
        intro,
        1 - z,
        spinAngle + (s.kind === "record" ? TAU * 2 * (1 - z) ** 3 : 0),
      );
      timer = requestAnimationFrame(pulse);
    };
    timer = requestAnimationFrame(pulse);
  }
  if (!muted && ctx && !paused) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    osc.frequency.setValueAtTime(s.kind === "mix" ? 150 : 410, t);
    osc.frequency.exponentialRampToValueAtTime(
      s.kind === "mix" ? 34 : 820,
      t + 0.18,
    );
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  }
}
function remix() {
  const s = recap[index];
  s.mix = ((s.mix || 0) + 1) % 4;
  mixes[s.kind] = s.mix;
  saveWrapped();
  colors(s);
  paintLive(performance.now());
  flourish();
  if (!paused) {
    elapsed = Math.min(1600, elapsed + performance.now() - started);
    started = performance.now();
  }
}
function pop(title, content, foot = "") {
  if (!panel.open) {
    wasPlaying = index >= 0 && !paused;
    if (index >= 0) setPause(true);
  }
  panel.innerHTML =
    '<div class="panelhead"><h2 id="panelTitle">' +
    title +
    '</h2><button class="control" aria-label="Close dialog" data-action="dismiss">' +
    icon.close +
    '</button></div><div class="panelbody">' +
    content +
    "</div>" +
    (foot ? '<div class="panelfoot">' + foot + "</div>" : "");
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function dismiss(resume = true) {
  cancelStudio();
  panel.classList.remove("studio-open");
  panel.close();
  if (wasPlaying && resume) setPause(false);
}
function picks(favorite = false, retain = false) {
  if (!retain) {
    draft = [...chosen];
    prefs = { ...answers };
  }
  const list = favorite ? events.filter((e) => draft.includes(e.id)) : events;
  pop(
    favorite ? "Which one would you run back?" : "Pick your events",
    (favorite
      ? ""
      : '<p>Select only events you attended. Review any preselected plans before continuing.</p><input type="search" id="find" placeholder="Search events or venues" aria-label="Search events or venues">') +
      '<div class="picks">' +
      list
        .map(
          (e) =>
            '<button class="pick" data-id="' +
            e.id +
            '" aria-pressed="' +
            (favorite ? fave === e.id : draft.includes(e.id)) +
            '" data-action="' +
            (favorite ? "setFavorite" : "toggle") +
            '"><span class="pic">' +
            coverArt(e) +
            '</span><span class="tick">' +
            ((favorite ? fave === e.id : draft.includes(e.id)) ? "✓" : "+") +
            "</span><small>" +
            dayText(e.day) +
            "</small>" +
            esc(e.title) +
            "</button>",
        )
        .join("") +
      '</div><p id="empty" hidden>No events found.</p>',
    favorite
      ? ""
      : '<button id="clear" data-action="clear">Clear picks</button><button id="continue" class="prime" data-action="continue">Continue (' +
          draft.length +
          ")</button>",
  );
  if (!favorite) updateDraft();
  if (!favorite)
    $("#find").oninput = (e) => {
      let visible = 0;
      panel.querySelectorAll(".pick").forEach((el) => {
        let v = byId(+el.dataset.id);
        el.hidden = !(v.title + " " + v.venue)
          .toLowerCase()
          .includes(e.target.value.toLowerCase().trim());
        if (!el.hidden) visible++;
      });
      $("#empty").hidden = !!visible;
    };
}
function syncArtist() {
  $("#confirm").disabled = !artistDraft;
  panel
    .querySelectorAll("[data-action=act]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.name === artistDraft),
    );
}
function syncAudio() {
  clearInterval(beat);
  const enabled = !muted && ctx;
  $("#audio").setAttribute("aria-pressed", enabled ? "true" : "false");
  $("#audioLabel").textContent = enabled ? "Sound on" : "Sound off";
  if (!enabled || (index >= 0 && paused) || document.hidden) return;
  let step = 0;
  function tone(f, end, type, t, amp, len) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(end, t + len * 0.68);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  function bar() {
    let t = ctx.currentTime + 0.016;
    const n = step % 16,
      b = Math.floor(step / 16) % 4;
    if ([0, 6, 10].includes(n)) tone(148, 44, "sine", t, 0.32, 0.245);
    if ([3, 7, 12, 14].includes(n))
      tone(n === 12 ? 470 : 820, 185, "triangle", t, 0.05, 0.076);
    if (n % 2 === 0 || n === 15) tone(6400, 3520, "square", t, 0.009, 0.04);
    let bass = [82.4, 65.4, 73.4, 61.7][b];
    if ([0, 5, 11].includes(n)) tone(bass, bass, "sine", t, 0.145, 0.42);
    if ([2, 5, 8, 13].includes(n)) {
      let f = [329.63, 392, 493.88, 440, 293.66, 329.63][
        (b + [2, 5, 8, 13].indexOf(n)) % 6
      ];
      tone(f, f, "triangle", t, 0.039, 0.33);
    }
    step++;
  }
  bar();
  beat = setInterval(
    bar,
    recap[index]?.kind === "mix" ? (beatLength * 1000) / 4 : 60000 / 108 / 4,
  );
}
const actions = {
  hit: trigger,
  remix,
  seek(b) {
    story(Number(b.dataset.index));
  },
  home() {
    if (index === -1) parent.location.assign("/");
    else home();
  },
  exit() {
    parent.location.assign("/");
  },
  play() {
    if (!confirmed || !chosen.length) return picks();
    make();
    paused = reduced;
    story(0);
  },
  returnToPicks() {
    picks(false, true);
  },
  edit() {
    picks();
  },
  favorite() {
    picks(true);
  },
  artist() {
    artistPanel(true);
  },
  setFavorite(b) {
    fave = +b.dataset.id;
    saveWrapped();
    dismiss(false);
    make();
    paused = !wasPlaying;
    story(index);
  },
  audio() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume();
      muted = !muted;
      syncAudio();
    } catch {
      $("#audioLabel").textContent = "Audio unavailable";
    }
  },
  pause() {
    if (index >= 0) setPause(!paused);
  },
  prev() {
    if (index > 0) {
      if (recap[index].final) paused = reduced;
      story(index - 1);
    }
  },
  next() {
    if (!gated()) story(index + 1);
  },
  toggle(b) {
    const id = +b.dataset.id,
      has = draft.includes(id);
    draft = has ? draft.filter((i) => i !== id) : [...draft, id];
    b.setAttribute("aria-pressed", String(!has));
    b.querySelector(".tick").textContent = has ? "+" : "✓";
    updateDraft();
  },
  clear() {
    draft = [];
    panel.querySelectorAll(".pick").forEach((b) => {
      b.setAttribute("aria-pressed", "false");
      b.querySelector(".tick").textContent = "+";
    });
    updateDraft();
  },
  continue() {
    if (draft.length) details();
  },
  backDetails: details,
  spotify: spotifyStart,
  act(b) {
    artistDraft = b.dataset.name;
    $("#custom").value = artistDraft;
    syncArtist();
  },
  saveArtist() {
    selectArtist();
    saveWrapped();
    dismiss(false);
    make();
    paused = !wasPlaying;
    story(index);
  },
  start() {
    selectArtist();
    chosen = [...draft];
    fave = chosen.includes(prefs.best) ? prefs.best : chosen[0];
    confirmed = true;
    saveWrapped();
    dismiss(false);
    actions.play();
  },
  dismiss() {
    dismiss();
  },
  share,
  async copy() {
    try {
      await navigator.clipboard.writeText($("textarea").value);
      $("#notice").textContent = "Caption copied.";
    } catch {
      $("textarea").select();
      $("#notice").textContent = "Select and copy the caption.";
    }
  },
};
function updateDraft() {
  $("#continue").disabled = !draft.length;
  $("#continue").textContent = "Continue (" + draft.length + ")";
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-action]");
  if (b && !b.disabled) actions[b.dataset.action](b);
});
panel.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
document.onkeydown = (e) => {
  if (panel.open) return;
  if (e.key === "Escape") home();
  if (index < 0) return;
  if (e.key === "ArrowRight") actions.next();
  if (e.key === "ArrowLeft") actions.prev();
  if (e.code === "Space" && !e.target.closest("button,a")) {
    e.preventDefault();
    actions.pause();
  }
};
let touch,
  lastSwipe = -1000;
$("#scene").ontouchstart = (e) => {
  touch =
    e.target.id === "foil" ||
    (recap[index]?.artist && e.target.tagName === "CANVAS")
      ? null
      : e.touches[0].clientX;
};
$("#scene").ontouchend = (e) => {
  if (index < 0 || touch === null) return;
  let dx = e.changedTouches[0].clientX - touch;
  if (Math.abs(dx) > 48) {
    lastSwipe = performance.now();
    if (dx > 0) actions.prev();
    else actions.next();
  }
};
document.onvisibilitychange = () => {
  if (document.hidden && index >= 0) setPause(true);
  syncAudio();
};
boot();

window.addEventListener("resize", () => {
  if (ready && paused && specialTimes[recap[index]?.kind])
    paintLive(performance.now());
});
