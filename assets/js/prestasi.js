import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 prestasi.js loaded");

const prestasiCol = collection(db, "prestasi");

let allData = {};
let editId = null;
let filterMode = "semua";

// ===================== FIRESTORE FUNCTIONS =====================

async function getPrestasi() {
  const snap = await getDocs(prestasiCol);
  const result = {};
  snap.forEach(d => { result[d.id] = d.data(); });
  return result;
}

async function addPrestasi(data) {
  const id = "prestasi" + Date.now();
  await setDoc(doc(db, "prestasi", id), data);
}

async function updatePrestasi(id, data) {
  await updateDoc(doc(db, "prestasi", id), data);
}

async function deletePrestasi(id) {
  await deleteDoc(doc(db, "prestasi", id));
}

// ===================== UI FUNCTIONS =====================

function updateMetrics() {
  const keys   = Object.keys(allData);
  const aktif  = keys.filter(k => allData[k].isAktif).length;
  const intl   = keys.filter(k => allData[k].tingkat === "internasional").length;

  document.getElementById("m-total").textContent        = keys.length;
  document.getElementById("m-aktif").textContent        = aktif;
  document.getElementById("m-nonaktif").textContent     = keys.length - aktif;
  document.getElementById("m-internasional").textContent = intl;
}

// Warna ikon trophy berdasarkan tingkat
function trophyColor(tingkat) {
  switch (tingkat) {
    case "internasional": return { bg: "#FEF3C7", color: "#D97706" };
    case "nasional":      return { bg: "#EDE9FE", color: "#7C3AED" };
    case "regional":      return { bg: "#ECFDF5", color: "#059669" };
    case "lokal":         return { bg: "#EFF6FF", color: "#2563EB" };
    default:              return { bg: "#F1F5F9", color: "#64748B" };
  }
}

function render() {
  updateMetrics();

  const tb = document.getElementById("tableData");
  const es = document.getElementById("emptyState");

  let keys = Object.keys(allData);
  if (filterMode === "aktif")          keys = keys.filter(k => allData[k].isAktif);
  if (filterMode === "nonaktif")       keys = keys.filter(k => !allData[k].isAktif);
  if (filterMode === "internasional")  keys = keys.filter(k => allData[k].tingkat === "internasional");
  if (filterMode === "nasional")       keys = keys.filter(k => allData[k].tingkat === "nasional");
  if (filterMode === "regional")       keys = keys.filter(k => allData[k].tingkat === "regional");
  if (filterMode === "lokal")          keys = keys.filter(k => allData[k].tingkat === "lokal");

  if (keys.length === 0) {
    tb.innerHTML = "";
    es.style.display = "block";
    return;
  }

  es.style.display = "none";

  tb.innerHTML = keys.map((key, idx) => {
    const d      = allData[key];
    const tc     = trophyColor(d.tingkat);
    const tingkat = d.tingkat || "-";
    const keterangan = d.keterangan
      ? (d.keterangan.length > 50 ? d.keterangan.substring(0, 50) + "..." : d.keterangan)
      : "";

    return `
      <tr>
        <td style="color:var(--muted);font-size:12px;font-weight:600;text-align:center">${idx + 1}</td>
        <td>
          <div class="trophy-icon" style="background:${tc.bg}">
            <i class="ti ti-trophy" style="color:${tc.color}"></i>
          </div>
        </td>
        <td>
          <div class="judul-cell">${escHtml(d.nama_penghargaan || "-")}</div>
          <div class="sub-cell">${escHtml(keterangan)}</div>
        </td>
        <td>
          ${tingkat !== "-"
            ? `<span class="badge ${tingkat}">${tingkat.charAt(0).toUpperCase() + tingkat.slice(1)}</span>`
            : `<span style="color:var(--muted);font-size:12px">-</span>`}
        </td>
        <td>
          <div class="judul-cell" style="font-weight:500">${d.tahun || "-"}</div>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="toggle-btn ${d.isAktif ? "on" : "off"}"
              onclick="toggleAktif('${key}')"
              title="${d.isAktif ? "Nonaktifkan" : "Aktifkan"}">
            </button>
            <span class="badge ${d.isAktif ? "aktif" : "nonaktif"}">
              ${d.isAktif ? "Aktif" : "Non-aktif"}
            </span>
          </div>
        </td>
        <td style="white-space:nowrap">
          <button class="action-btn" onclick="editItem('${key}')" title="Edit">
            <i class="ti ti-edit"></i>
          </button>
          <button class="action-btn del" onclick="hapus('${key}')" title="Hapus" style="margin-left:4px">
            <i class="ti ti-trash"></i>
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

async function loadData() {
  console.log("📦 loadData jalan");
  try {
    allData = await getPrestasi();
    console.log("🔥 RAW DATA:", allData);
    render();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data prestasi!", "error");
  }
}

// ===================== FORM FUNCTIONS =====================

window.toggleForm = function () {
  const fc     = document.getElementById("formCard");
  const isOpen = fc.classList.contains("show");

  if (isOpen) {
    cancelEdit();
  } else {
    fc.classList.add("show");
    document.getElementById("btnAddLabel").textContent = "Tutup Form";
    document.getElementById("nama_penghargaan").focus();
  }
};

window.cancelEdit = function () {
  editId = null;

  ["nama_penghargaan", "keterangan", "tingkat", "tahun"].forEach(id => {
    document.getElementById(id).value = "";
  });
  document.getElementById("isAktif").value = "true";

  document.getElementById("formTitle").textContent     = "Tambah Prestasi Baru";
  document.getElementById("editBadge").style.display   = "none";
  document.getElementById("saveBtnLabel").textContent  = "Simpan Prestasi";
  document.getElementById("formCard").classList.remove("show");
  document.getElementById("btnAddLabel").textContent   = "Tambah Prestasi";
};

window.editItem = function (id) {
  const d = allData[id];
  editId  = id;

  document.getElementById("nama_penghargaan").value = d.nama_penghargaan || "";
  document.getElementById("keterangan").value       = d.keterangan        || "";
  document.getElementById("tingkat").value          = d.tingkat           || "";
  document.getElementById("tahun").value            = d.tahun             || "";
  document.getElementById("isAktif").value          = d.isAktif ? "true" : "false";

  document.getElementById("formCard").classList.add("show");
  document.getElementById("formTitle").textContent    = "Edit Prestasi";
  document.getElementById("editBadge").style.display  = "inline-flex";
  document.getElementById("saveBtnLabel").textContent = "Update Prestasi";
  document.getElementById("btnAddLabel").textContent  = "Tutup Form";

  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
};

window.saveData = async function () {
  const nama = document.getElementById("nama_penghargaan").value.trim();

  if (!nama) {
    showToast("Nama penghargaan tidak boleh kosong!", "error");
    document.getElementById("nama_penghargaan").focus();
    return;
  }

  const data = {
    nama_penghargaan: nama,
    keterangan:       document.getElementById("keterangan").value.trim(),
    tingkat:          document.getElementById("tingkat").value,
    tahun:            document.getElementById("tahun").value
      ? parseInt(document.getElementById("tahun").value)
      : null,
    isAktif: document.getElementById("isAktif").value === "true",
  };

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    if (editId) {
      await updatePrestasi(editId, data);
      allData[editId] = data;
      showToast("Prestasi berhasil diupdate! ✅", "success");
    } else {
      await addPrestasi(data);
      await loadData();
      showToast("Prestasi berhasil ditambahkan! ✅", "success");
    }

    cancelEdit();
    render();
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  } finally {
    btn.textContent = editId ? "Update Prestasi" : "Simpan Prestasi";
  }
};

window.toggleAktif = async function (id) {
  const current = allData[id].isAktif;
  try {
    await updatePrestasi(id, { isAktif: !current });
    allData[id].isAktif = !current;
    render();
    showToast(`Prestasi ${!current ? "diaktifkan ✅" : "dinonaktifkan"}`, "success");
  } catch (err) {
    console.error("❌ Gagal toggle:", err);
    showToast("Gagal mengubah status!", "error");
  }
};

window.hapus = async function (id) {
  if (!confirm(`Hapus prestasi "${allData[id].nama_penghargaan}"?`)) return;
  try {
    await deletePrestasi(id);
    delete allData[id];
    render();
    showToast("Prestasi berhasil dihapus!", "success");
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

// ===================== INIT =====================

loadData();