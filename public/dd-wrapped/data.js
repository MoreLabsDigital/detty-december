const events = [],
  storageKey = "dd-wrapped-2026-v1",
  oauthKey = "dd-wrapped-login";
const clientId =
  window.parent === window
    ? ""
    : new URLSearchParams(location.search).get("client") || "";
const redirect = location.origin + "/wrapped";
const genres = [
  "Amapiano",
  "Afrobeats",
  "Afro House",
  "Hip-hop",
  "R&B",
  "Alté",
  "Gospel",
  "Highlife",
  "Dancehall",
  "Gqom",
  "Fuji",
  "Soul",
  "Techno",
];
let prefs = {},
  answers = {},
  suggestions = [],
  planned = [],
  confirmed = false;
function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || {};
  } catch {
    return {};
  }
}
function validImage(src) {
  try {
    const u = new URL(src, location.origin);
    if (u.protocol === "https:" || u.origin === location.origin) return u.href;
  } catch {}
  return "";
}
function eventIds(keys) {
  return events
    .filter((e) => Array.isArray(keys) && keys.includes(e.key))
    .map((e) => e.id);
}
function keys(ids) {
  return ids.map((id) => byId(id)?.key).filter(Boolean);
}
function saveWrapped() {
  const data = {
    chosen: keys(chosen),
    fave: byId(fave)?.key,
    artist,
    answers,
    mixes,
  };
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {}
}
function nightCount(ids) {
  return new Set(ids.map((i) => byId(i).day)).size;
}
function defaults() {
  return { time: "", genre: "", hits: "", sunrise: "", spotifyId: "" };
}
async function boot() {
  try {
    const response = await fetch("/api/events", {
      cache: "no-store",
      signal: AbortSignal.timeout(18000),
    });
    if (!response.ok) throw Error();
    const { events: rows } = await response.json();
    const seen = new Set();
    for (const r of rows
      .filter((r) => /^2026-12-\d\dT/.test(r.start))
      .sort((a, b) => a.start.localeCompare(b.start))) {
      if (!r.id || seen.has(r.id) || !r.title) continue;
      seen.add(r.id);
      events.push({
        id: events.length + 1,
        key: r.id,
        title: String(r.title),
        venue: /to be announced/i.test(r.venue) ? "" : String(r.venue || ""),
        day: Number(r.start.slice(8, 10)),
        image: r.imageUrl ? validImage(r.imageUrl) : "",
        category: r.category || "Experiences",
      });
    }
    if (!events.length) throw Error();
  } catch {
    $("#scene").innerHTML =
      '<section class="waiting"><h1>No December events available yet.</h1><button class="prime" id="retry">Try again</button><a href="/explore" target="_top">Explore events</a></section>';
    $("#retry").onclick = () => location.reload();
    return;
  }
  const saved = readLocal(storageKey);
  planned = eventIds(readLocal("detty-december-v1").itinerary);
  chosen = eventIds(saved.chosen);
  confirmed = !!chosen.length;
  if (!confirmed) chosen = planned.slice();
  fave = eventIds([saved.fave])[0] || chosen[0];
  artist = typeof saved.artist === "string" ? saved.artist.slice(0, 28) : "";
  answers = { ...defaults(), ...saved.answers };
  prefs = { ...answers };
  for (const [name, val] of Object.entries(saved.mixes || {}))
    if (
      Number.isInteger(val) &&
      val >= 0 &&
      val < 4 &&
      Object.hasOwn(palette, name)
    )
      mixes[name] = val;
  home();
  if (parent === window || parent.location.origin !== location.origin) return;
  const query = new URLSearchParams(parent.location.search);
  if (query.has("code") || query.has("error")) {
    parent.history.replaceState(parent.history.state, "", "/wrapped");
    await finishSpotify(query);
  }
}
function coverIds() {
  const list = [
    ...new Set([
      ...chosen,
      ...events.filter((e) => e.image).map((e) => e.id),
      ...events.map((e) => e.id),
    ]),
  ].filter((id) => byId(id)?.image);
  const order = list.length ? list : events.map((e) => e.id);
  return Array.from({ length: 4 }, (_, i) => order[i % order.length]);
}
function coverArt(e) {
  return e.image
    ? '<img loading="lazy" referrerpolicy="no-referrer" src="' +
        esc(e.image) +
        '" alt="' +
        esc(e.title) +
        ' flyer">'
    : '<span class="missing">' + esc(e.title) + "</span>";
}
document.addEventListener(
  "error",
  (e) => {
    if (
      e.target instanceof HTMLImageElement &&
      e.target.closest(".flyer,.pic")
    ) {
      const tag = document.createElement("span");
      tag.className = "missing";
      tag.textContent = e.target.alt;
      e.target.replaceWith(tag);
    }
  },
  true,
);
function details() {
  const d = nightCount(draft);
  const old = Number(prefs.hits);
  const hits = prefs.hits !== "" && old <= d ? String(old) : "";
  const numbers = (v) =>
    '<option value="">Skip</option>' +
    Array.from(
      { length: d + 1 },
      (_, i) =>
        "<option " +
        (v === String(i) ? "selected" : "") +
        ">" +
        i +
        "</option>",
    ).join("");
  pop(
    "After the party",
    `<div class="questions">
 <p>${plural(d, "night")} out. Add the details you remember. You can leave any of these blank.</p>
 <label>Latest time you got home<input type="time" id="late" value="${esc(prefs.time)}"></label>
 <label>Nights you stayed out past sunrise<select id="rise">${numbers(prefs.sunrise)}</select></label>
 <label>Sound of your December<select id="genre"><option value="">Skip</option>${genres.map((g) => "<option " + (prefs.genre === g ? "selected" : "") + ">" + g + "</option>").join("")}</select></label>
 <label>How many nights ended with that sound?<select id="hits">${numbers(hits)}</select></label>
 <label>Which event would you run back?<select id="best">${events
   .filter((e) => draft.includes(e.id))
   .map(
     (e) =>
       '<option value="' +
       e.id +
       '" ' +
       (e.id === (prefs.best || fave) ? "selected" : "") +
       ">" +
       esc(e.title) +
       "</option>",
   )
   .join("")}</select></label>
 </div>`,
    '<button data-action="returnToPicks">Back</button><button class="prime" id="nextDetails">Choose artist</button>',
  );
  $("#nextDetails").onclick = () => {
    prefs = {
      ...prefs,
      time: $("#late").value,
      genre: $("#genre").value,
      hits: $("#hits").value,
      sunrise: $("#rise").value,
      best: +$("#best").value,
    };
    artistPanel(false);
  };
}
function choosePersona(n, d, streak, types) {
  if (n >= 10 || streak >= 4)
    return [
      "The Main Character",
      [
        "Front row, first to arrive,",
        "last to leave. December",
        "didn't happen to you.",
        "You happened to December.",
      ],
    ];
  if (n <= 2)
    return [
      "The Selective One",
      [
        "You picked your nights.",
        "The group chat got a yes",
        "only when the flyer",
        "was worth leaving home for.",
      ],
    ];
  if (n > d)
    return [
      "The Party Hopper",
      [
        "One night. Two wristbands.",
        "You had another address",
        "before the DJ even",
        "played the last song.",
      ],
    ];
  if (types.length >= 3)
    return [
      "The All-Rounder",
      [
        "From food fairs to raves,",
        "you had a different plan",
        "for every mood. Lagos",
        "kept up. Just about.",
      ],
    ];
  return [
    "The Vibe Curator",
    [
      "You found the good spots",
      "before the group chat",
      "even asked. Everyone",
      "followed your lead.",
    ],
  ];
}
// Spotify PKCE. The verifier is per tab and the access token stays in memory.
function url64(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
async function spotifyStart() {
  try {
    const verifier = url64(crypto.getRandomValues(new Uint8Array(48))),
      state = url64(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = url64(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(verifier),
        ),
      ),
    );
    sessionStorage.setItem(
      oauthKey,
      JSON.stringify({
        state,
        verifier,
        at: Date.now(),
        draft: keys(draft),
        prefs,
        best: byId(prefs.best)?.key,
      }),
    );
    const params = new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      redirect_uri: redirect,
      scope: "user-top-read",
      state,
      code_challenge_method: "S256",
      code_challenge: challenge,
    });
    parent.location.assign("https://accounts.spotify.com/authorize?" + params);
  } catch {
    $("#matches").textContent =
      "Spotify needs a secure connection and session storage. Enter your artist below.";
  }
}
async function finishSpotify(q) {
  try {
    const job = JSON.parse(sessionStorage.getItem(oauthKey) || "null");
    sessionStorage.removeItem(oauthKey);
    if (
      !job ||
      !job.state ||
      job.state !== q.get("state") ||
      Date.now() - job.at > 900000
    )
      return;
    draft = eventIds(job.draft);
    if (!draft.length) return picks();
    prefs = { ...job.prefs, best: eventIds([job.best])[0] || draft[0] };
    artistPanel(false);
    const area = $("#matches");
    area.textContent = "Finding your top artists…";
    if (!q.get("code")) throw Error();
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: q.get("code"),
        redirect_uri: redirect,
        client_id: clientId,
        code_verifier: job.verifier,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw Error();
    const token = await response.json();
    const list = await fetch(
      "https://api.spotify.com/v1/me/top/artists?time_range=short_term&limit=6",
      {
        headers: { Authorization: "Bearer " + token.access_token },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!list.ok) throw Error();
    suggestions = (await list.json()).items.filter(
      (x) => /^[a-zA-Z0-9]{22}$/.test(x.id) && x.name,
    );
    if (!suggestions.length) throw Error();
    if (area.isConnected) showArtists();
  } catch {
    if ($("#matches"))
      $("#matches").textContent =
        "No Spotify results available. Type your pick or try again.";
  }
}
function showArtists() {
  $("#matches").innerHTML =
    '<p>From Spotify · Last four weeks</p><div class="artist-list">' +
    suggestions
      .map(
        (a, i) =>
          '<button data-action="act" data-index="' +
          i +
          '" data-name="' +
          esc(a.name) +
          '">' +
          esc(a.name) +
          "</button>",
      )
      .join("") +
    "</div>";
  syncArtist();
}
function artistPanel(direct) {
  if (direct) {
    draft = chosen.slice();
    prefs = { ...answers };
  }
  artistDraft = artist;
  pop(
    "Artist of December",
    "<p>Pick the artist who soundtracked your December.</p>" +
      (clientId
        ? '<button class="quiet" data-action="spotify">' +
          icon.spot +
          "Connect Spotify</button><p>Choose from your top artists over the last four weeks.</p>"
        : "") +
      '<div id="matches" role="status"></div><label>Artist name<input id="custom" maxlength="28" value="' +
      esc(artist) +
      '" placeholder="Type an artist name"></label>',
    '<button data-action="' +
      (direct ? "dismiss" : "backDetails") +
      '">Back</button><button class="prime" id="confirm" data-action="' +
      (direct ? "saveArtist" : "start") +
      '">' +
      (direct ? "Save artist" : "Play Wrapped") +
      "</button>",
  );
  $("#custom").oninput = (e) => {
    artistDraft = e.target.value.trim();
    syncArtist();
  };
  if (suggestions.length) showArtists();
  syncArtist();
}
function selectArtist() {
  if (!artistDraft) return;
  const found = suggestions.find((a) => a.name === artistDraft);
  prefs.spotifyId =
    found?.id || (artist === artistDraft ? answers.spotifyId : "");
  artist = artistDraft;
  answers = { ...prefs };
  delete answers.best;
}
