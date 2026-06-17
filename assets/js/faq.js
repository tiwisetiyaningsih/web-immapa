import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 faq.js loaded");

const faqCol = collection(db, "faq");

let allData    = {};
let editId     = null;
let filterMode = "semua";
let openId     = null; // ID accordion yang sedang terbuka

// ===================== FIRESTORE FUNCTIONS =====================

async function getFaq() {
  const snap = await getDocs(faqCol);
  const result = {};
  snap.forEach(d => { result[d.id] = d.data(); });
  return result;
}

async function addFaq(data) {
  const id = "faq" + Date.now();
  await setDoc(doc(db, "faq", id), data);
}

async function updateFaq(id, data) {
  await updateDoc(doc(db, "faq", id), data);
}

async function deleteFaq(id) {
  await deleteDoc(doc(db, "faq", id));
}

// ===================== UI FUNCTIONS =====================

function updateMetrics() {
  const keys    = Object.keys(allData);
  const aktif   = keys.filter(k => allData[k].isAktif).length;

  document.getElementById("m-total").textContent    = keys.length;
  document.getElementById("m-aktif").textContent    = aktif;
  document.getElementById("m-nonaktif").textContent = keys.length - aktif;
}

function getFilteredKeys() {
  const search = (document.getElementById("searchInput")?.value || "").toLowerCase().trim();
  let keys = Object.keys(allData);

  if (filterMode === "aktif")    keys = keys.filter(k =>  allData[k].isAktif);
  if (filterMode === "nonaktif") keys = keys.filter(k => !allData[k].isAktif);

  if (search) {
    keys = keys.filter(k => {
      const d = allData[k];
      return (d.pertanyaan || "").toLowerCase().includes(search)
          || (d.jawaban    || "").toLowerCase().includes(search);
    });
  }

  return keys;
}

function render() {
  updateMetrics();

  const list  = document.getElementById("faqList");
  const empty = document.getElementById("emptyState");
  const keys  = getFilteredKeys();

  if (keys.length === 0) {
    list.innerHTML   = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";

  list.innerHTML = keys.map((key, idx) => {
    const d      = allData[key];
    const isOpen = openId === key;
    const aktif  = d.isAktif;

    return `
      <div class="faq-item ${aktif ? "" : "nonaktif"} ${isOpen ? "open" : ""}" id="faqItem_${key}">
        <div class="faq-header" onclick="toggleAccordion('${key}')">
          <div class="faq-num">${idx + 1}</div>
          <div class="faq-q">${escHtml(d.pertanyaan || "-")}</div>
          <div class="faq-meta">
            <span class="badge ${aktif ? "aktif" : "nonaktif"}">
              ${aktif ? "Aktif" : "Nonaktif"}
            </span>
          </div>
          <i class="ti ti-chevron-down faq-chevron"></i>
        </div>
        <div class="faq-body">
          <div class="faq-answer">${escHtml(d.jawaban || "-")}</div>
          <div class="faq-actions">
            <button class="action-btn" onclick="editItem('${key}'); event.stopPropagation()" title="Edit">
              <i class="ti ti-edit"></i>
            </button>
            <button class="action-btn ${aktif ? "toggle-on" : "toggle-off"}"
              onclick="toggleAktif('${key}'); event.stopPropagation()"
              title="${aktif ? "Nonaktifkan" : "Aktifkan"}">
              <i class="ti ${aktif ? "ti-eye-off" : "ti-eye"}"></i>
            </button>
            <button class="action-btn del" onclick="hapus('${key}'); event.stopPropagation()" title="Hapus">
              <i class="ti ti-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

async function loadData() {
  console.log("📦 loadData jalan");
  try {
    allData = await getFaq();
    console.log("🔥 RAW DATA:", allData);
    render();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data FAQ!", "error");
  }
}

// ===================== ACCORDION =====================

window.toggleAccordion = function (id) {
  openId = openId === id ? null : id;
  render();
};

// ===================== FORM FUNCTIONS =====================

window.toggleForm = function () {
  const fc     = document.getElementById("formCard");
  const isOpen = fc.classList.contains("show");

  if (isOpen) {
    cancelEdit();
  } else {
    fc.classList.add("show");
    document.getElementById("btnAddLabel").textContent = "Tutup Form";
    document.getElementById("pertanyaan").focus();
  }
};

window.cancelEdit = function () {
  editId = null;

  document.getElementById("pertanyaan").value = "";
  document.getElementById("jawaban").value    = "";
  document.getElementById("isAktif").value    = "true";

  document.getElementById("cPertanyaan").textContent  = "0 / 150";
  document.getElementById("cJawaban").textContent     = "0 / 500";

  document.getElementById("formTitle").textContent    = "Tambah FAQ Baru";
  document.getElementById("editBadge").style.display  = "none";
  document.getElementById("saveBtnLabel").textContent = "Simpan FAQ";
  document.getElementById("formCard").classList.remove("show");
  document.getElementById("btnAddLabel").textContent  = "Tambah FAQ";
};

window.editItem = function (id) {
  const d = allData[id];
  editId  = id;

  document.getElementById("pertanyaan").value = d.pertanyaan || "";
  document.getElementById("jawaban").value    = d.jawaban    || "";
  document.getElementById("isAktif").value    = d.isAktif ? "true" : "false";

  countChars("pertanyaan", "cPertanyaan", 150);
  countChars("jawaban",    "cJawaban",    500);

  document.getElementById("formCard").classList.add("show");
  document.getElementById("formTitle").textContent    = "Edit FAQ";
  document.getElementById("editBadge").style.display  = "inline-flex";
  document.getElementById("saveBtnLabel").textContent = "Update FAQ";
  document.getElementById("btnAddLabel").textContent  = "Tutup Form";

  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
};

window.saveData = async function () {
  const pertanyaan = document.getElementById("pertanyaan").value.trim();
  const jawaban    = document.getElementById("jawaban").value.trim();

  if (!pertanyaan) {
    showToast("Pertanyaan tidak boleh kosong!", "error");
    document.getElementById("pertanyaan").focus();
    return;
  }
  if (!jawaban) {
    showToast("Jawaban tidak boleh kosong!", "error");
    document.getElementById("jawaban").focus();
    return;
  }

  const data = {
    pertanyaan,
    jawaban,
    isAktif: document.getElementById("isAktif").value === "true",
  };

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    if (editId) {
      await updateFaq(editId, data);
      allData[editId] = data;
      showToast("FAQ berhasil diupdate! ✅", "success");
    } else {
      await addFaq(data);
      await loadData();
      showToast("FAQ berhasil ditambahkan! ✅", "success");
    }

    cancelEdit();
    render();
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  } finally {
    btn.textContent = editId ? "Update FAQ" : "Simpan FAQ";
  }
};

window.toggleAktif = async function (id) {
  const current = allData[id].isAktif;
  try {
    await updateFaq(id, { isAktif: !current });
    allData[id].isAktif = !current;
    render();
    showToast(`FAQ ${!current ? "diaktifkan ✅" : "dinonaktifkan"}`, "success");
  } catch (err) {
    console.error("❌ Gagal toggle:", err);
    showToast("Gagal mengubah status!", "error");
  }
};

window.hapus = async function (id) {
  const q = allData[id].pertanyaan || "FAQ ini";
  if (!confirm(`Hapus FAQ "${q}"?`)) return;
  try {
    await deleteFaq(id);
    delete allData[id];
    if (openId === id) openId = null;
    render();
    showToast("FAQ berhasil dihapus!", "success");
  } catch (err) {
    console.error("❌ Gagal hapus:", err);
    showToast("Gagal menghapus data!", "error");
  }
};

window.filterData = function (mode, btn) {
  filterMode = mode;
  document.querySelectorAll(".filter-tab").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  render();
};

// ===================== CHAR COUNTER =====================

window.countChars = function (inputId, countId, max) {
  const val = document.getElementById(inputId)?.value || "";
  const el  = document.getElementById(countId);
  if (!el) return;
  el.textContent = `${val.length} / ${max}`;
  el.style.color = val.length > max ? "var(--red)" : "var(--muted)";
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

// ===================== INIT =====================

loadData();