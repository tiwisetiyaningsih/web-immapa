import { db } from "./firebase-config.js";
import {
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 oprec.js loaded");

const OPREC_REF = doc(db, "oprec", "main_oprec");

let steps = [];
let isAktif = true;
let editingIndex = null;

// ===================== FIRESTORE FUNCTIONS =====================

async function getOprec() {
  const snap = await getDoc(OPREC_REF);
  return snap.exists() ? snap.data() : null;
}

async function saveOprec(data) {
  await setDoc(OPREC_REF, data, { merge: true });
}

// ===================== LOAD DATA =====================

async function loadData() {
  console.log("📦 loadData jalan");
  try {
    const data = await getOprec();
    if (!data) {
      renderStatus();
      renderSteps();
      updateMetrics();
      return;
    }

    document.getElementById("link_oprec").value  = data.link_oprec                 ?? "";
    document.getElementById("syarat_umum").value = data.syarat_umum                ?? "";
    document.getElementById("dokumen").value      = data.dokumen_yang_diperlukan    ?? "";

    isAktif = data.isAktif ?? true;
    steps   = Array.isArray(data.alur_pendaftaran) ? [...data.alur_pendaftaran] : [];
    steps.sort((a, b) => a.step - b.step);

    renderStatus();
    renderSteps();
    updateMetrics();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data oprec!", "error");
  }
}

// ===================== METRICS =====================

function updateMetrics() {
  document.getElementById("m-steps").textContent = steps.length;

  const link = document.getElementById("link_oprec").value.trim();
  if (link) {
    try {
      document.getElementById("m-link").textContent = new URL(link).hostname;
    } catch {
      document.getElementById("m-link").textContent = link.substring(0, 18) + "…";
    }
  } else {
    document.getElementById("m-link").textContent = "-";
  }

  document.getElementById("m-status").textContent = isAktif ? "Buka" : "Tutup";
}

// ===================== SAVE INFO =====================

window.saveInfo = async function () {
  const data = {
    link_oprec:               document.getElementById("link_oprec").value.trim(),
    syarat_umum:              document.getElementById("syarat_umum").value.trim(),
    dokumen_yang_diperlukan:  document.getElementById("dokumen").value.trim(),
    alur_pendaftaran:         steps,
    isAktif:                  isAktif,
  };

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    await saveOprec(data);
    document.getElementById("saveStatus").style.display = "none";
    updateMetrics();
    showToast("Informasi oprec berhasil disimpan! ✅", "success");
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan informasi!", "error");
  } finally {
    btn.textContent = "Simpan Informasi";
  }
};

// ===================== TOGGLE STATUS =====================

window.toggleOprec = async function () {
  const prev = isAktif;
  isAktif = !isAktif;

  try {
    await saveOprec({ isAktif });
    renderStatus();
    updateMetrics();
    showToast(`Oprec ${isAktif ? "dibuka ✅" : "ditutup 🔒"}`, "success");
  } catch (err) {
    isAktif = prev; // rollback
    console.error("❌ Gagal toggle:", err);
    showToast("Gagal mengubah status oprec!", "error");
  }
};

function renderStatus() {
  const toggle = document.getElementById("toggleStatus");
  const badge  = document.getElementById("statusBadge");
  const sub    = document.getElementById("statusSub");
  const icon   = document.getElementById("statusIcon");

  if (isAktif) {
    toggle.className      = "toggle-btn on";
    badge.className       = "badge aktif";
    badge.textContent     = "Aktif";
    sub.textContent       = "Oprec sedang dibuka";
    icon.style.background = "var(--green-bg)";
    icon.innerHTML        = `<i class="ti ti-door-enter" style="color:var(--green);font-size:22px"></i>`;
  } else {
    toggle.className      = "toggle-btn off";
    badge.className       = "badge nonaktif";
    badge.textContent     = "Nonaktif";
    sub.textContent       = "Oprec sedang ditutup";
    icon.style.background = "var(--red-bg)";
    icon.innerHTML        = `<i class="ti ti-door-off" style="color:var(--red);font-size:22px"></i>`;
  }
}

// ===================== RENDER STEPS =====================

function renderSteps() {
  const list  = document.getElementById("stepList");
  const empty = document.getElementById("stepEmpty");

  list.innerHTML = "";

  if (steps.length === 0) {
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";

  list.innerHTML = steps.map((s, idx) => `
    <div class="step-item">
      <div class="step-num">${s.step}</div>
      <div class="step-content">
        <div class="step-judul">${escHtml(s.judul)}</div>
        <div class="step-desc">${escHtml(s.deskripsi)}</div>
      </div>
      <div class="step-actions">
        <button class="action-btn" onclick="editStep(${idx})" title="Edit">
          <i class="ti ti-pencil"></i>
        </button>
        <button class="action-btn del" onclick="hapusStep(${idx})" title="Hapus">
          <i class="ti ti-trash"></i>
        </button>
      </div>
    </div>
  `).join("");
}

// ===================== STEP FORM =====================

window.toggleStepForm = function () {
  const form   = document.getElementById("stepForm");
  const isOpen = form.classList.contains("show");

  if (isOpen) {
    cancelStepForm();
  } else {
    editingIndex = null;
    resetStepForm();
    document.getElementById("step_no").value             = steps.length + 1;
    document.getElementById("stepSaveLbl").textContent   = "Tambah Tahap";
    document.getElementById("btnStepLabel").textContent  = "Tutup";
    form.classList.add("show");
    document.getElementById("step_judul").focus();
  }
};

window.cancelStepForm = function () {
  document.getElementById("stepForm").classList.remove("show");
  document.getElementById("btnStepLabel").textContent = "Tambah Tahap";
  editingIndex = null;
  resetStepForm();
};

function resetStepForm() {
  document.getElementById("step_judul").value = "";
  document.getElementById("step_no").value    = "";
  document.getElementById("step_desc").value  = "";
}

window.editStep = function (idx) {
  const s = steps[idx];
  editingIndex = idx;

  document.getElementById("step_judul").value          = s.judul     || "";
  document.getElementById("step_no").value             = s.step      || "";
  document.getElementById("step_desc").value           = s.deskripsi || "";
  document.getElementById("stepSaveLbl").textContent   = "Simpan Perubahan";
  document.getElementById("btnStepLabel").textContent  = "Tutup";

  const form = document.getElementById("stepForm");
  form.classList.add("show");
  form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  document.getElementById("step_judul").focus();
};

window.saveStep = async function () {
  const judul     = document.getElementById("step_judul").value.trim();
  const stepNo    = parseInt(document.getElementById("step_no").value);
  const deskripsi = document.getElementById("step_desc").value.trim();

  if (!judul) {
    showToast("Judul tahap tidak boleh kosong!", "error");
    return;
  }
  if (!stepNo || stepNo < 1) {
    showToast("No. urut tidak valid!", "error");
    return;
  }

  const stepObj = { step: stepNo, judul, deskripsi };

  if (editingIndex !== null) {
    steps[editingIndex] = stepObj;
  } else {
    steps.push(stepObj);
  }

  steps.sort((a, b) => a.step - b.step);

  try {
    await saveOprec({ alur_pendaftaran: steps });
    renderSteps();
    updateMetrics();
    const msg = editingIndex !== null ? "Tahap berhasil diperbarui! ✅" : "Tahap berhasil ditambahkan! ✅";
    cancelStepForm();
    showToast(msg, "success");
  } catch (err) {
    console.error("❌ Gagal simpan step:", err);
    showToast("Gagal menyimpan tahap!", "error");
  }
};

window.hapusStep = async function (idx) {
  if (!confirm(`Hapus tahap "${steps[idx].judul}"?`)) return;

  steps.splice(idx, 1);

  try {
    await saveOprec({ alur_pendaftaran: steps });
    renderSteps();
    updateMetrics();
    showToast("Tahap berhasil dihapus!", "success");
  } catch (err) {
    console.error("❌ Gagal hapus step:", err);
    showToast("Gagal menghapus tahap!", "error");
    await loadData(); // restore jika gagal
  }
};

// ===================== MARK UNSAVED =====================

window.markUnsaved = function () {
  const el = document.getElementById("saveStatus");
  el.style.display  = "inline-flex";
  el.textContent    = "Belum disimpan";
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

// ===================== HELPER =====================

function escHtml(str = "") {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ===================== INIT =====================

loadData();