import { db } from "./firebase-config.js";
import {
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 struktur.js loaded");

const STRUKTUR_REF = doc(db, "struktural", "main_struktural");

// Field definitions: key firestore → { label, icon, group }
const FIELDS = [
  // Inti
  { key: "ketua_umum",      label: "Ketua Umum",         icon: "ti-crown",        group: "inti" },
  { key: "wakil_ketua",     label: "Wakil Ketua",         icon: "ti-star",         group: "inti" },
  // Sekretaris
  { key: "sekre_1",         label: "Sekretaris 1",        icon: "ti-notebook",     group: "sekre" },
  { key: "sekre_2",         label: "Sekretaris 2",        icon: "ti-notebook",     group: "sekre" },
  // Bendahara
  { key: "bendahara_1",     label: "Bendahara 1",         icon: "ti-coin",         group: "bendahara" },
  { key: "bendahara_2",     label: "Bendahara 2",         icon: "ti-coin",         group: "bendahara" },
  // Sekretaris Jendral
  { key: "sekre_jendral_1", label: "Sekretaris Jendral 1", icon: "ti-writing",    group: "sekjend" },
  { key: "sekre_jendral_2", label: "Sekretaris Jendral 2", icon: "ti-writing",    group: "sekjend" },
  // Divisi
  { key: "divisi_internal", label: "Divisi Internal",     icon: "ti-users-group", group: "divisi" },
  { key: "divisi_eksternal",label: "Divisi Eksternal",    icon: "ti-world",       group: "divisi" },
  { key: "divisi_kominfo",  label: "Divisi Kominfo",      icon: "ti-device-tv",   group: "divisi" },
  { key: "divisi_pengmas",  label: "Divisi Pengmas",      icon: "ti-heart",       group: "divisi" },
  { key: "divisi_senbud",   label: "Divisi Senbud",       icon: "ti-music",       group: "divisi" },
  { key: "divisi_biskre",   label: "Divisi Biskre",       icon: "ti-briefcase",   group: "divisi" },
];

const GROUP_LABELS = {
  inti:      "Pimpinan Inti",
  sekre:     "Sekretaris",
  bendahara: "Bendahara",
  sekjend:   "Sekretaris Jendral",
  divisi:    "Divisi",
};

let currentData = {};

// ===================== FIRESTORE FUNCTIONS =====================

async function getStruktur() {
  const snap = await getDoc(STRUKTUR_REF);
  return snap.exists() ? snap.data() : {};
}

async function saveStruktur(data) {
  await setDoc(STRUKTUR_REF, data, { merge: true });
}

// ===================== LOAD DATA =====================

async function loadData() {
  console.log("📦 loadData jalan");
  try {
    currentData = await getStruktur();
    console.log("🔥 RAW DATA:", currentData);
    renderOrgChart();
    renderForm();
    updateMetrics();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data struktural!", "error");
  }
}

// ===================== METRICS =====================

function updateMetrics() {
  const total  = FIELDS.length;
  const terisi = FIELDS.filter(f => currentData[f.key] && currentData[f.key].trim() !== "").length;
  const kosong = total - terisi;

  document.getElementById("m-total").textContent  = terisi;
  document.getElementById("m-kosong").textContent = kosong;
  // m-divisi statis = 6, tidak perlu diubah
}

// ===================== ORG CHART =====================

function orgNode(field) {
  const name  = (currentData[field.key] || "").trim();
  const empty = name === "";
  const cls   = field.group === "inti" && field.key === "ketua_umum" ? "ketua"
              : field.group === "inti" ? "wakil"
              : field.group;
  return `
    <div class="org-node ${cls}">
      <div class="org-role">${field.label}</div>
      <div class="org-name ${empty ? "empty" : ""}">${empty ? "Belum diisi" : escHtml(name)}</div>
    </div>
  `;
}

function renderOrgChart() {
  const by = group => FIELDS.filter(f => f.group === group);

  const html = `
    <div class="org-tree">

      <!-- Ketua Umum -->
      <div class="org-row root" style="padding-bottom:0">
        ${orgNode(by("inti")[0])}
      </div>

      <!-- Wakil Ketua -->
      <div class="org-row">
        ${orgNode(by("inti")[1])}
      </div>

      <!-- Sekre + Sekjend + Bendahara -->
      <div style="display:flex;justify-content:center;gap:48px;padding:16px 0;position:relative;">
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div class="org-section-label">Sekretaris</div>
          <div style="display:flex;gap:10px">
            ${by("sekre").map(orgNode).join("")}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div class="org-section-label">Sek. Jendral</div>
          <div style="display:flex;gap:10px">
            ${by("sekjend").map(orgNode).join("")}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div class="org-section-label">Bendahara</div>
          <div style="display:flex;gap:10px">
            ${by("bendahara").map(orgNode).join("")}
          </div>
        </div>
      </div>

      <!-- Divisi -->
      <div style="padding-top:4px">
        <div class="org-section-label" style="margin-bottom:10px">Divisi</div>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px">
          ${by("divisi").map(orgNode).join("")}
        </div>
      </div>

    </div>
  `;

  document.getElementById("orgBody").innerHTML = html;
}

// ===================== FORM =====================

function renderForm() {
  const groups = ["inti", "sekre", "bendahara", "sekjend", "divisi"];

  let html = "";

  groups.forEach(group => {
    const fields = FIELDS.filter(f => f.group === group);
    const isDiv  = group === "divisi";
    const gridClass = isDiv ? "form-grid-3" : "form-grid";

    html += `<div class="form-section-label">${GROUP_LABELS[group]}</div>`;
    html += `<div class="${gridClass}">`;
    fields.forEach(f => {
      const val = escAttr(currentData[f.key] || "");
      html += `
        <div class="field">
          <label>${f.label}</label>
          <div class="input-with-icon">
            <i class="ti ${f.icon}"></i>
            <input
              id="field_${f.key}"
              placeholder="Masukkan nama lengkap"
              value="${val}"
              oninput="markUnsaved()"
            >
          </div>
        </div>
      `;
    });
    html += `</div>`;
  });

  html += `
    <div style="margin-top:20px">
      <button class="btn-save" onclick="saveData()">
        <i class="ti ti-device-floppy"></i>
        <span id="saveBtnLabel">Simpan Struktural</span>
      </button>
    </div>
  `;

  document.getElementById("formBody").innerHTML = html;
}

// ===================== SAVE DATA =====================

window.saveData = async function () {
  const data = {};
  FIELDS.forEach(f => {
    const el = document.getElementById(`field_${f.key}`);
    data[f.key] = el ? el.value.trim() : "";
  });

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    await saveStruktur(data);
    currentData = { ...currentData, ...data };
    document.getElementById("saveStatus").style.display = "none";
    renderOrgChart();
    updateMetrics();
    showToast("Struktural berhasil disimpan! ✅", "success");
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  } finally {
    btn.textContent = "Simpan Struktural";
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