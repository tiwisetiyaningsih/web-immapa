import { db } from "./firebase-config.js";
import {
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 kerjasama.js loaded");

const KERJASAMA_REF = doc(db, "kerjasama", "main_kerjasama");

// ===================== FIRESTORE FUNCTIONS =====================

async function getKerjasama() {
  const snap = await getDoc(KERJASAMA_REF);
  return snap.exists() ? snap.data() : {};
}

async function saveKerjasama(data) {
  await setDoc(KERJASAMA_REF, data, { merge: true });
}

// ===================== LOAD DATA =====================

async function loadData() {
  console.log("📦 loadData jalan");
  try {
    const data = await getKerjasama();
    console.log("🔥 RAW DATA:", data);

    const guidebook      = data.guidebook       || "";
    const link_kerjasama = data.link_kerjasama  || "";

    document.getElementById("guidebook").value       = guidebook;
    document.getElementById("link_kerjasama").value  = link_kerjasama;

    renderGuidebookPreview(guidebook);
    renderLinkPreview(link_kerjasama);
    updateMetrics(guidebook, link_kerjasama);
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data kerjasama!", "error");
  }
}

// ===================== METRICS =====================

function updateMetrics(guidebook, linkKerjasama) {
  const mGuide = document.getElementById("m-guidebook");
  const mLink  = document.getElementById("m-link");

  if (guidebook) {
    mGuide.className   = "metric-val";
    mGuide.textContent = shortenUrl(guidebook);
  } else {
    mGuide.className   = "metric-val empty";
    mGuide.textContent = "Belum diisi";
  }

  if (linkKerjasama) {
    mLink.className   = "metric-val";
    mLink.textContent = shortenUrl(linkKerjasama);
  } else {
    mLink.className   = "metric-val empty";
    mLink.textContent = "Belum diisi";
  }
}

function shortenUrl(url) {
  try {
    const u    = new URL(url);
    const path = u.pathname.length > 18
      ? u.pathname.substring(0, 18) + "…"
      : u.pathname;
    return u.hostname + path;
  } catch {
    return url.length > 30 ? url.substring(0, 30) + "…" : url;
  }
}

// ===================== PREVIEW — GUIDEBOOK =====================

window.renderGuidebookPreview = function (url) {
  const wrap = document.getElementById("guidebookPreview");
  url = (url || "").trim();

  if (url) {
    wrap.innerHTML = `
      <a href="${escAttr(url)}" target="_blank" rel="noopener" class="pdf-preview-box has-link">
        <div class="pdf-icon-wrap" style="background:#EDE9FE">
          <i class="ti ti-file-type-pdf" style="color:#7C3AED"></i>
        </div>
        <div class="pdf-label" style="color:#5B21B6">Buka Guidebook PDF</div>
        <div class="pdf-sub">Klik untuk membuka di tab baru</div>
        <div class="pdf-url-badge">${escHtml(url)}</div>
      </a>
    `;
  } else {
    wrap.innerHTML = `
      <div class="pdf-preview-box">
        <div class="pdf-icon-wrap" style="background:#F1F5F9">
          <i class="ti ti-file-off" style="color:#94A3B8;font-size:28px"></i>
        </div>
        <div class="pdf-label" style="color:var(--muted)">Belum ada guidebook</div>
        <div class="pdf-sub">Isi URL PDF di form di bawah</div>
      </div>
    `;
  }
};

// ===================== PREVIEW — LINK KERJASAMA =====================

window.renderLinkPreview = function (url) {
  const wrap = document.getElementById("linkPreview");
  url = (url || "").trim();

  if (url) {
    // Coba deteksi platform
    const label = detectPlatformLabel(url);

    wrap.innerHTML = `
      <a href="${escAttr(url)}" target="_blank" rel="noopener" class="link-preview-box has-link">
        <div class="link-icon-wrap" style="background:#D1FAE5">
          <i class="ti ti-external-link" style="color:#059669;font-size:28px"></i>
        </div>
        <div class="pdf-label" style="color:#065F46">Buka Form Kerjasama</div>
        <div class="pdf-sub">${escHtml(label)}</div>
        <div class="link-url-badge">${escHtml(url)}</div>
      </a>
    `;
  } else {
    wrap.innerHTML = `
      <div class="link-preview-box">
        <div class="link-icon-wrap" style="background:#F1F5F9">
          <i class="ti ti-link-off" style="color:#94A3B8;font-size:28px"></i>
        </div>
        <div class="pdf-label" style="color:var(--muted)">Belum ada link form</div>
        <div class="pdf-sub">Isi URL form di bawah</div>
      </div>
    `;
  }
};

function detectPlatformLabel(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes("google"))  return "Google Forms — Klik untuk membuka";
    if (host.includes("typeform")) return "Typeform — Klik untuk membuka";
    if (host.includes("tally"))   return "Tally.so — Klik untuk membuka";
    if (host.includes("notion"))  return "Notion — Klik untuk membuka";
    if (host.includes("airtable")) return "Airtable — Klik untuk membuka";
    return "Klik untuk membuka di tab baru";
  } catch {
    return "Klik untuk membuka di tab baru";
  }
}

// ===================== SAVE DATA =====================

window.saveData = async function () {
  const guidebook      = document.getElementById("guidebook").value.trim();
  const link_kerjasama = document.getElementById("link_kerjasama").value.trim();

  if (!guidebook && !link_kerjasama) {
    showToast("Isi minimal satu field sebelum menyimpan!", "error");
    return;
  }

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    await saveKerjasama({ guidebook, link_kerjasama });
    document.getElementById("saveStatus").style.display = "none";
    updateMetrics(guidebook, link_kerjasama);
    showToast("Data kerjasama berhasil disimpan! ✅", "success");
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  } finally {
    btn.textContent = "Simpan Kerjasama";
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
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escAttr(str = "") {
  return String(str).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// ===================== INIT =====================

loadData();