import { db } from "./firebase-config.js";
import {
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 contact.js loaded");

const CONTACT_REF = doc(db, "contact", "main_contact");

// Definisi semua platform — urutan sesuai tampilan preview chips
const PLATFORMS = [
  { id: "whatsapp",  label: "WhatsApp",  icon: "ti-brand-whatsapp",  chipClass: "chip-wa",   buildUrl: v => `https://wa.me/${v.replace(/\D/g, "")}` },
  { id: "instagram", label: "Instagram", icon: "ti-brand-instagram", chipClass: "chip-ig",   buildUrl: v => `https://instagram.com/${v.replace("@", "")}` },
  { id: "email",     label: "Email",     icon: "ti-mail",            chipClass: "chip-mail", buildUrl: v => `mailto:${v}` },
  { id: "youtube",   label: "YouTube",   icon: "ti-brand-youtube",   chipClass: "chip-yt",   buildUrl: v => v },
  { id: "tiktok",    label: "TikTok",    icon: "ti-brand-tiktok",    chipClass: "chip-tk",   buildUrl: v => `https://tiktok.com/@${v.replace("@", "")}` },
  { id: "spotify",   label: "Spotify",   icon: "ti-brand-spotify",   chipClass: "chip-sp",   buildUrl: v => v },
  { id: "line",      label: "Line",      icon: "ti-brand-line",      chipClass: "chip-ln",   buildUrl: v => `https://line.me/R/ti/p/${v.replace("@", "")}` },
];

// ===================== FIRESTORE FUNCTIONS =====================

async function getContact() {
  const snap = await getDoc(CONTACT_REF);
  return snap.exists() ? snap.data() : {};
}

async function saveContact(data) {
  await setDoc(CONTACT_REF, data, { merge: true });
}

// ===================== LOAD DATA =====================

async function loadData() {
  console.log("📦 loadData jalan");
  try {
    const data = await getContact();
    console.log("🔥 RAW DATA:", data);

    // Isi semua field
    document.getElementById("nama_cp").value  = data.nama_cp   || "";
    document.getElementById("whatsapp").value = data.whatsapp  || "";
    document.getElementById("instagram").value= data.instagram || "";
    document.getElementById("email").value    = data.email     || "";
    document.getElementById("youtube").value  = data.youtube   || "";
    document.getElementById("tiktok").value   = data.tiktok    || "";
    document.getElementById("spotify").value  = data.spotify   || "";
    document.getElementById("line").value     = data.line      || "";

    updateMetrics();
    renderPreview();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data kontak!", "error");
  }
}

// ===================== METRICS =====================

function updateMetrics() {
  const nama = document.getElementById("nama_cp").value.trim();

  // Hitung platform terisi (exclude nama_cp)
  const terisi = PLATFORMS.filter(p => {
    const val = document.getElementById(p.id)?.value.trim();
    return val && val !== "";
  }).length;

  document.getElementById("m-cp").textContent     = nama || "-";
  document.getElementById("m-terisi").textContent  = terisi;
  document.getElementById("m-kosong").textContent  = PLATFORMS.length - terisi;
}

// ===================== PREVIEW =====================

function renderPreview() {
  // Nama
  const nama = document.getElementById("nama_cp").value.trim();
  document.getElementById("prev-nama").textContent = nama || "IMMAPA";

  // Social chips
  const chips = document.getElementById("prev-chips");
  chips.innerHTML = PLATFORMS.map(p => {
    const val   = (document.getElementById(p.id)?.value || "").trim();
    const empty = !val;
    const url   = empty ? "#" : p.buildUrl(val);
    const label = empty ? p.label : (val.length > 24 ? val.substring(0, 24) + "…" : val);

    return `
      <a href="${escAttr(url)}"
         target="${empty ? "_self" : "_blank"}"
         rel="noopener"
         class="social-chip ${p.chipClass} ${empty ? "empty" : ""}"
         title="${escAttr(empty ? `${p.label} belum diisi` : val)}">
        <i class="ti ${p.icon}"></i>
        ${escHtml(label)}
      </a>
    `;
  }).join("");
}

// Live preview saat oninput
window.livePreview = function () {
  renderPreview();
  updateMetrics();
};

// ===================== SAVE DATA =====================

window.saveData = async function () {
  const nama_cp   = document.getElementById("nama_cp").value.trim();
  const whatsapp  = document.getElementById("whatsapp").value.trim();
  const instagram = document.getElementById("instagram").value.trim();
  const email     = document.getElementById("email").value.trim();

  // Validasi wajib
  if (!nama_cp) {
    showToast("Nama contact person wajib diisi!", "error");
    document.getElementById("nama_cp").focus();
    return;
  }
  if (!whatsapp) {
    showToast("Nomor WhatsApp wajib diisi!", "error");
    document.getElementById("whatsapp").focus();
    return;
  }
  if (!instagram) {
    showToast("Instagram wajib diisi!", "error");
    document.getElementById("instagram").focus();
    return;
  }
  if (!email) {
    showToast("Email wajib diisi!", "error");
    document.getElementById("email").focus();
    return;
  }

  const data = {
    nama_cp,
    whatsapp,
    instagram,
    email,
    youtube:  document.getElementById("youtube").value.trim(),
    tiktok:   document.getElementById("tiktok").value.trim(),
    spotify:  document.getElementById("spotify").value.trim(),
    line:     document.getElementById("line").value.trim(),
  };

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    await saveContact(data);
    document.getElementById("saveStatus").style.display = "none";
    updateMetrics();
    renderPreview();
    showToast("Kontak berhasil disimpan! ✅", "success");
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  } finally {
    btn.textContent = "Simpan Kontak";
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