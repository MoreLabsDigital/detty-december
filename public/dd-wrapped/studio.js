// Create a single archive for multi-card downloads.
const YEAR = 2026;
const table = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});
async function pack(files) {
  const parts = [],
    directory = [];
  let offset = 0,
    size = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    let crc = 0xffffffff;
    for (const b of new Uint8Array(await file.arrayBuffer()))
      crc = (crc >>> 8) ^ table[(crc ^ b) & 255];
    const entry = new DataView(new ArrayBuffer(30));
    entry.setUint32(0, 0x04034b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(12, ((YEAR - 1980) << 9) + (12 << 5) + 1, true);
    entry.setUint32(14, ~crc, true);
    entry.setUint32(18, file.size, true);
    entry.setUint32(22, file.size, true);
    entry.setUint16(26, name.length, true);
    const header = new DataView(new ArrayBuffer(46));
    header.setUint32(0, 0x02014b50, true);
    header.setUint16(4, 20, true);
    new Uint8Array(header.buffer, 6, 26).set(
      new Uint8Array(entry.buffer, 4, 26),
    );
    header.setUint32(42, offset, true);
    parts.push(entry.buffer, name, file);
    directory.push(header.buffer, name);
    size += 46 + name.length;
    offset += 30 + name.length + file.size;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new File(
    [...parts, ...directory, end.buffer],
    "detty-wrapped-" + YEAR + ".zip",
    { type: "application/zip" },
  );
}

// A single render job at a time. The animation is encoded on the visitor's device.
let exportSession;
function canvasOf(w) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = (w * 16) / 9;
  return cv;
}
function stopJob(session) {
  if (!session) return;
  session.active = false;
  session.cancel?.();
  session.queue?.abort();
  for (const url of session.urls) URL.revokeObjectURL(url);
  session.urls.clear();
}
function cancelStudio() {
  if (exportSession) {
    stopJob(exportSession);
    exportSession = null;
  }
}
function makeLoop(s, session, progress) {
  const cv = canvasOf(432),
    c = cv.getContext("2d", { willReadFrequently: true });
  const seconds = specialTimes[s.kind] || 3.2,
    frames = specialTimes[s.kind] ? Math.round(seconds * 10) : 40;
  return new Promise((resolve, reject) => {
    const worker = new Worker("./encode.js", { type: "module" });
    let i = 0,
      prev = -1;
    function end(err, bytes) {
      worker.terminate();
      cv.width = 1;
      session.cancel = null;
      if (err) reject(err);
      else resolve(new Blob([bytes], { type: "image/gif" }));
    }
    session.cancel = () => end(new Error("Cancelled"));
    worker.onerror = () => end(new Error("Encoding unavailable"));
    worker.onmessage = ({ data }) => {
      if (data.error) return end(new Error(data.error));
      if (data.bytes) {
        progress(1);
        return end(null, data.bytes);
      }
      next();
    };
    function next() {
      try {
        if (!session.active) return session.cancel();
        const t = i / frames,
          roll = s.kind === "roll",
          cut = roll ? Math.floor(t * s.photos.length) : 0;
        if (specialTimes[s.kind]) fullScene(cv, s, t * seconds, "gif");
        else renderPrint(cv, s, t, 1);
        const pixels = c.getImageData(0, 0, cv.width, cv.height).data;
        worker.postMessage(
          {
            pixels,
            width: cv.width,
            height: cv.height,
            delay: specialTimes[s.kind] ? 100 : 80,
            local:
              cut !== prev ||
              (s.kind === "clock" && i % 4 === 0) ||
              (s.kind === "persona" && i <= 20),
            last: i === frames - 1,
          },
          [pixels.buffer],
        );
        prev = cut;
        progress(i++ / frames);
      } catch (e) {
        end(e);
      }
    }
    next();
  });
}
async function makeFile(s, format, session, progress) {
  await Promise.all([loadFonts(), ...s.photos.map(getPrint)]);
  if (!session.active) throw Error("Cancelled");
  if (s.photos.some((id) => !artCache.get(id)?.pic))
    throw Error("Flyer unavailable");
  let blob;
  if (format === "gif") blob = await makeLoop(s, session, progress);
  else {
    const cv = canvasOf(1080);
    renderPrint(cv, s, 0.16);
    blob = await new Promise((r) => cv.toBlob(r, "image/png"));
    cv.width = 1;
  }
  if (!blob) throw Error("Image unavailable");
  return new File(
    [blob],
    "Detty-" + String(s.num).padStart(2, "0") + "-" + s.kind + "." + format,
    { type: blob.type },
  );
}
function share() {
  cancelStudio();
  let focus = index,
    selected = new Set([index]),
    format = "png";
  pop(
    "Share your Wrapped",
    `
  <div class="studio">
   <div class="monitor"><div id="sample"></div><div class="film-nav"><button id="less" aria-label="Show previous card">${icon.prev}</button><span id="watch"></span><button id="more" aria-label="Show next card">${icon.next}</button></div></div>
   <div class="options">
    <div class="mode"><button id="still">Image</button><button id="loop">GIF <span>↻</span></button></div>
    <small id="spec"></small>
    <div class="choose"><b id="amount"></b><button id="all">Select all</button></div>
    <div id="prints">${recap.map((r, i) => '<button data-idx="' + i + '" aria-label="' + esc(r.label) + '" title="' + esc(r.label) + '"><canvas width="135" height="240"></canvas><span>✓</span></button>').join("")}</div>
    <div id="delivery"></div>
    <details><summary>Share caption</summary><textarea readonly aria-label="Caption"></textarea><button class="quiet" data-action="copy">Copy caption</button></details>
    <small id="notice" role="status"></small>
   </div>
  </div>`,
  );
  panel.classList.add("studio-open");
  const thumbs = [...panel.querySelectorAll("[data-idx]")];
  const prep = Promise.all([
    loadFonts(),
    ...new Set(recap.flatMap((r) => r.photos).map(getPrint)),
  ]);
  prep.then(() =>
    thumbs.forEach((b, i) => {
      if (b.isConnected) renderPrint(b.querySelector("canvas"), recap[i], 0.18);
    }),
  );
  thumbs.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (selected.has(i)) selected.delete(i);
        else selected.add(i);
        focus = selected.has(i) || !selected.size ? i : [...selected].at(-1);
        update();
      }),
  );
  $("#less").onclick = () => shift(-1);
  $("#more").onclick = () => shift(1);
  function shift(n) {
    focus = (focus + recap.length + n) % recap.length;
    selected = new Set([focus]);
    update();
  }
  $("#all").onclick = () => {
    selected =
      selected.size === recap.length
        ? new Set()
        : new Set(recap.map((_, i) => i));
    update();
  };
  $("#still").onclick = () => {
    format = "png";
    update();
  };
  $("#loop").onclick = () => {
    format = "gif";
    update();
  };
  function update() {
    cancelStudio();
    const job = (exportSession = { active: true, urls: new Set() });
    const ids = [...selected].sort((a, b) => a - b),
      n = ids.length,
      card = recap[focus];
    const gif = format === "gif";
    $("#still").setAttribute("aria-pressed", !gif);
    $("#loop").setAttribute("aria-pressed", gif);
    $("#spec").textContent = gif
      ? "432 × 768 · " + (specialTimes[card.kind] || 3.2) + " s · silent loop"
      : "1080 × 1920 · PNG · Story size";
    $("#watch").textContent = card.label;
    $("#all").textContent = n === recap.length ? "Deselect all" : "Select all";
    $("#amount").textContent = n + " of " + recap.length + " selected";
    $("#notice").textContent = "";
    thumbs.forEach((b, i) => b.setAttribute("aria-pressed", selected.has(i)));
    const strip = $("#prints"),
      thumb = thumbs[focus];
    if (strip.scrollWidth > strip.clientWidth) {
      const dx =
        thumb.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      if (dx < 0 || dx + thumb.clientWidth > strip.clientWidth)
        strip.scrollLeft += dx - (strip.clientWidth - thumb.clientWidth) / 2;
    }
    const view = canvasOf(432);
    $("#sample").replaceChildren(view);
    prep.then(() => {
      if (job.active) renderPrint(view, card, 0.16);
    });
    const caption =
      n === 1 && !card.final
        ? card.label + " — " + (card.count ? card.count + " " : "") + card.title
        : plural(stats.n, "event") +
          " in " +
          plural(stats.d, "day") +
          " outside. " +
          stats.persona +
          ". Artist of December — " +
          stats.artist;
    $("textarea").value = caption + " #DettyDecemberWrapped";
    const output = $("#delivery");
    output.innerHTML = "";
    if (!n) {
      output.textContent = "Pick a card to share.";
      return;
    }
    if (n > 1) {
      const btn = document.createElement("button");
      btn.className = "prime";
      btn.textContent = "Prepare " + n + (gif ? " GIFs" : " images");
      btn.onclick = build;
      output.append(btn);
      return;
    }
    build();
    async function build() {
      output.innerHTML =
        '<div class="loading"><span role="status">Preparing…</span><progress max="1" value="0"></progress></div>';
      const value = output.querySelector("progress"),
        status = output.querySelector("span");
      try {
        const files = [];
        for (let j = 0; j < ids.length; j++) {
          if (!job.active) return;
          status.textContent =
            "Making " + (gif ? "GIF" : "image") + " " + (j + 1) + " of " + n;
          const f = await makeFile(recap[ids[j]], format, job, (p) => {
            value.value = (j + p) / n;
          });
          if (!job.active) return;
          files.push(f);
          value.value = (j + 1) / n;
        }
        const urlFor = (file) => {
          const url = URL.createObjectURL(file);
          job.urls.add(url);
          return url;
        };
        const save = n === 1 ? files[0] : await pack(files);
        if (!job.active) return;
        const url = urlFor(save);
        if (!reduced || !gif) {
          const image = new Image();
          image.alt = card.label + " preview";
          image.src = n === 1 ? url : urlFor(files[ids.indexOf(focus)]);
          $("#sample").replaceChildren(image);
        }
        const a = document.createElement("a");
        a.href = url;
        a.download = save.name;
        a.className = "prime";
        a.textContent =
          n === 1 ? (gif ? "Save GIF" : "Save image") : "Save ZIP";
        output.replaceChildren(a);
        let can = false;
        try {
          can = !!(navigator.share && navigator.canShare?.({ files }));
        } catch {}
        if (can) {
          const send = document.createElement("button");
          send.className = "prime";
          send.innerHTML = icon.share + "Share";
          a.className = "quiet";
          send.onclick = async () => {
            try {
              await navigator.share({ files });
            } catch (e) {
              if (job.active && e.name !== "AbortError")
                $("#notice").textContent =
                  "Save and upload to the app from your gallery.";
            }
          };
          output.prepend(send);
        }
        const note = document.createElement("small");
        note.textContent =
          n > 1
            ? "The ZIP includes each selected card as a separate file."
            : gif
              ? "GIF playback depends on your social app."
              : "Ready for Stories or WhatsApp Status.";
        output.append(note);
      } catch (e) {
        if (job.active) {
          output.innerHTML =
            '<span>Couldn’t export. Try a single image or retry.</span><button class="quiet">Retry</button>';
          output.querySelector("button").onclick = build;
        }
      }
    }
  }
  update();
}
