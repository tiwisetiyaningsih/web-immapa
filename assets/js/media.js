import { db } from "./firebase-config.js";
import {
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 media.js loaded");

const MEDIA_REF = doc(db, "media", "main_media");

// ===================== FIRESTORE FUNCTIONS =====================

async function getMedia() {
  const snap = await getDoc(MEDIA_REF);
  return snap.exists() ? snap.data() : {};
}

async function saveMedia(data) {
  await setDoc(MEDIA_REF, data, { merge: true });
}

// ===================== LOAD DATA =====================

async function loadData() {
  console.log("📦 loadData jalan");
  try {
    const data = await getMedia();
    console.log("🔥 RAW DATA:", data);

    const video   = data.video_profil || "";
    const podcast = data.podcast      || "";

    document.getElementById("video_profil").value = video;
    document.getElementById("podcast").value      = podcast;

    renderYoutube(video);
    renderSpotify(podcast);
    updateMetrics(video, podcast);
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data media!", "error");
  }
}

// ===================== METRICS =====================

function updateMetrics(video, podcast) {
  const mVideo   = document.getElementById("m-video");
  const mPodcast = document.getElementById("m-podcast");

  if (video) {
    const ytId = extractYoutubeId(video);
    mVideo.className = "metric-val";
    mVideo.textContent = ytId ? `ID: ${ytId}` : shortenUrl(video);
  } else {
    mVideo.className = "metric-val empty";
    mVideo.textContent = "Belum diisi";
  }

  if (podcast) {
    mPodcast.className = "metric-val";
    mPodcast.textContent = shortenUrl(podcast);
  } else {
    mPodcast.className = "metric-val empty";
    mPodcast.textContent = "Belum diisi";
  }
}

function shortenUrl(url) {
  try {
    const u = new URL(url);
    const path = u.pathname.length > 20
      ? u.pathname.substring(0, 20) + "…"
      : u.pathname;
    return u.hostname + path;
  } catch {
    return url.length > 30 ? url.substring(0, 30) + "…" : url;
  }
}

// ===================== YOUTUBE HELPERS =====================

/**
 * Ekstrak YouTube video ID dari berbagai format URL:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://www.youtube.com/embed/VIDEO_ID
 *   https://youtube.com/shorts/VIDEO_ID
 */
function extractYoutubeId(url) {
  if (!url) return null;
  const patterns = [
    /[?&]v=([^&#]+)/,
    /youtu\.be\/([^?&#]+)/,
    /youtube\.com\/embed\/([^?&#]+)/,
    /youtube\.com\/shorts\/([^?&#]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function renderYoutube(url) {
  const wrap = document.getElementById("ytPreview");
  const id   = extractYoutubeId(url);

  if (id) {
    wrap.innerHTML = `
      <div class="yt-embed-wrap">
        <iframe
          src="https://www.youtube.com/embed/${id}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen>
        </iframe>
      </div>
      <div class="preview-url">
        <i class="ti ti-link"></i>
        <a href="${escAttr(url)}" target="_blank" rel="noopener">${escHtml(url)}</a>
      </div>
    `;
  } else if (url) {
    wrap.innerHTML = `
      <div class="yt-placeholder">
        <i class="ti ti-alert-circle"></i>
        <span>URL YouTube tidak valid</span>
      </div>
      <div class="preview-url">
        <i class="ti ti-link"></i>
        <span style="color:var(--red)">${escHtml(url)}</span>
      </div>
    `;
  } else {
    wrap.innerHTML = `
      <div class="yt-placeholder">
        <i class="ti ti-brand-youtube"></i>
        <span>Belum ada video</span>
      </div>
    `;
  }
}

// ===================== SPOTIFY HELPERS =====================

/**
 * Konversi Spotify URL ke embed URL.
 * open.spotify.com/show/ID        → embed/show/ID
 * open.spotify.com/episode/ID     → embed/episode/ID
 * open.spotify.com/playlist/ID    → embed/playlist/ID
 * open.spotify.com/track/ID       → embed/track/ID
 */
function buildSpotifyEmbed(url) {
  if (!url) return null;
  try {
    const u    = new URL(url);
    const path = u.pathname; // /show/xxx atau /episode/xxx dll
    if (u.hostname.includes("spotify.com")) {
      return `https://open.spotify.com/embed${path}`;
    }
  } catch { /* skip */ }
  return null;
}

function spotifyHeight(url) {
  if (!url) return 152;
  if (url.includes("/show/"))     return 232;
  if (url.includes("/episode/"))  return 232;
  if (url.includes("/playlist/")) return 380;
  if (url.includes("/track/"))    return 152;
  return 232;
}

function renderSpotify(url) {
  const wrap   = document.getElementById("spotifyPreview");
  const embed  = buildSpotifyEmbed(url);
  const height = spotifyHeight(url);

  if (embed) {
    wrap.innerHTML = `
      <div class="spotify-embed-wrap">
        <iframe
          src="${escAttr(embed)}"
          height="${height}"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy">
        </iframe>
      </div>
      <div class="preview-url" style="margin-top:10px">
        <i class="ti ti-link"></i>
        <a href="${escAttr(url)}" target="_blank" rel="noopener">${escHtml(url)}</a>
      </div>
    `;
  } else if (url) {
    wrap.innerHTML = `
      <div class="spotify-placeholder">
        <i class="ti ti-alert-circle"></i>
        <span>URL Spotify tidak valid</span>
      </div>
      <div class="preview-url" style="margin-top:10px">
        <i class="ti ti-link"></i>
        <span style="color:var(--red)">${escHtml(url)}</span>
      </div>
    `;
  } else {
    wrap.innerHTML = `
      <div class="spotify-placeholder">
        <i class="ti ti-brand-spotify"></i>
        <span>Belum ada podcast</span>
      </div>
    `;
  }
}

// ===================== LIVE PREVIEW (oninput) =====================

window.previewYoutube = function (val) {
  renderYoutube(val.trim());
};

window.previewSpotify = function (val) {
  renderSpotify(val.trim());
};

// ===================== SAVE DATA =====================

window.saveData = async function () {
  const video   = document.getElementById("video_profil").value.trim();
  const podcast = document.getElementById("podcast").value.trim();

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    await saveMedia({ video_profil: video, podcast });
    document.getElementById("saveStatus").style.display = "none";
    updateMetrics(video, podcast);
    showToast("Media berhasil disimpan! ✅", "success");
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  } finally {
    btn.textContent = "Simpan Media";
  }
};

// ===================== MARK UNSAVED =====================

window.markUnsaved = function () {
  const el = document.getElementById("saveStatus");
  el.style.display = "inline-flex";
  el.textContent   = "Belum disimpan";
};

// ===================== TOAST =====================

function showToast(msg, type = "success") {
  const toast = document.getElementById("toast");
  const icon  = document.getElementById("toastIcon");
  const msgEl = document.getElementById("toastMsg");

  toast.className   = `toast ${type}`;
  icon.className    = `ti ${type === "success" ? "ti-check" : "ti-x"}`;
  msgEl.textContent = msg;

  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

// ===================== HELPERS =====================

function escHtml(str = "") {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escAttr(str = "") {
  return str.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// ===================== INIT =====================

loadData();