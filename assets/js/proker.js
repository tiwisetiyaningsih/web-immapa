import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 proker.js loaded");

// ===================== TOAST =====================

function showToast(msg, type = "success") {
  const toast = document.getElementById("toast");
  const icon = document.getElementById("toastIcon");
  const msgEl = document.getElementById("toastMsg");

  toast.className = `toast ${type}`;
  icon.className = `ti ${type === "success" ? "ti-check" : "ti-x"}`;
  msgEl.textContent = msg;

  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

// ===================== HELPERS =====================

function fixGDriveUrl(url = "") {
  if (!url) return url;
  const m = url.match(/\/file\/d\/([^/]+)/);
  if (m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w800`;
  return url;
}

function resetFotoPreview() {
  document.getElementById("fotoFile").value = "";
  document.getElementById("foto").value = "";
  document.getElementById("fotoPreviewImg").src = "";
  document.getElementById("fotoPreviewAdmin").style.display = "none";
}

function setFotoPreview(url) {
  if (!url) { resetFotoPreview(); return; }
  document.getElementById("foto").value = url;
  document.getElementById("fotoPreviewImg").src = url;
  document.getElementById("fotoPreviewAdmin").style.display = "block";
}

// ===================== UPLOAD FOTO (Base64) =====================

window.previewUpload = function(input) {
  const file = input.files[0];
  if (!file) return;

  if (file.size > 1 * 1024 * 1024) {
    showToast("Ukuran foto maksimal 1MB!", "error");
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = e => {
    const base64 = e.target.result;
    document.getElementById("fotoPreviewImg").src = base64;
    document.getElementById("fotoPreviewAdmin").style.display = "block";
    document.getElementById("foto").value = base64;
    showToast("Foto siap! ✅", "success");
  };
  reader.readAsDataURL(file);
};

// ===================== FIRESTORE =====================

const prokerCol = collection(db, "proker");

let allData = {};
let editId = null;
let filterMode = "semua";

async function getProker() {
  const snap = await getDocs(prokerCol);
  const result = {};
  snap.forEach(d => { result[d.id] = d.data(); });
  return result;
}

async function addProker(data) {
  const id = "proker" + Date.now();
  await setDoc(doc(db, "proker", id), data);
}

async function updateProker(id, data) {
  await updateDoc(doc(db, "proker", id), data);
}

async function deleteProker(id) {
  await deleteDoc(doc(db, "proker", id));
}

// ===================== UI =====================

function updateMetrics() {
  const keys = Object.keys(allData);
  const aktif = keys.filter(k => allData[k].isAktif).length;
  const kats = new Set(keys.map(k => allData[k].kategori).filter(Boolean)).size;

  document.getElementById("m-total").textContent = keys.length;
  document.getElementById("m-aktif").textContent = aktif;
  document.getElementById("m-nonaktif").textContent = keys.length - aktif;
  document.getElementById("m-kategori").textContent = kats;
}

function render() {
  updateMetrics();

  const tb = document.getElementById("tableData");
  const es = document.getElementById("emptyState");

  let keys = Object.keys(allData);
  if (filterMode === "aktif") keys = keys.filter(k => allData[k].isAktif);
  if (filterMode === "nonaktif") keys = keys.filter(k => !allData[k].isAktif);

  if (keys.length === 0) {
    tb.innerHTML = "";
    es.style.display = "block";
    return;
  }

  es.style.display = "none";

  tb.innerHTML = keys.map((key, idx) => {
    const d = allData[key];
    const kat = d.kategori || "-";
    const katClass = kat === "seminar" ? "kat" : kat === "webinar" ? "amber" : "kat";

    const fotoSrc = d.foto_proker ? fixGDriveUrl(d.foto_proker) : "";
    const fotoHtml = fotoSrc
      ? `<img src="${fotoSrc}" class="foto-thumb" onerror="this.style.display='none'" alt="foto">`
      : `<div class="foto-thumb"><i class="ti ti-photo-off" style="font-size:14px;color:var(--muted)"></i></div>`;

    const desc = d.deskripsi ? d.deskripsi.substring(0, 40) + "..." : "";

    return `
      <tr>
        <td style="color:var(--muted);font-size:12px;font-weight:600;text-align:center">${idx + 1}</td>
        <td>${fotoHtml}</td>
        <td>
          <div class="judul-cell">${d.judul || "-"}</div>
          <div class="sub-cell">${desc}</div>
        </td>
        <td>
          <div class="judul-cell" style="font-weight:500">${d.tanggal || "-"}</div>
          <div class="sub-cell">${d.waktu || "-"}</div>
        </td>
        <td><span class="badge ${katClass}">${kat}</span></td>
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
    allData = await getProker();
    render();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data!", "error");
  }
}

// ===================== FORM =====================

window.toggleForm = function () {
  const fc = document.getElementById("formCard");
  const isOpen = fc.classList.contains("show");
  if (isOpen) {
    cancelEdit();
  } else {
    fc.classList.add("show");
    document.getElementById("btnAddLabel").textContent = "Tutup Form";
  }
};

window.cancelEdit = function () {
  editId = null;

  ["judul", "tanggal", "waktu", "kategori", "deskripsi"].forEach(id => {
    document.getElementById(id).value = "";
  });

  resetFotoPreview();

  const btnSave = document.querySelector(".btn-save");
  btnSave.disabled = false;
  btnSave.style.opacity = "";
  btnSave.style.cursor = "";

  document.getElementById("isAktif").value = "true";
  document.getElementById("formTitle").textContent = "Tambah Proker Baru";
  document.getElementById("editBadge").style.display = "none";
  document.getElementById("saveBtnLabel").textContent = "Simpan Proker";
  document.getElementById("formCard").classList.remove("show");
  document.getElementById("btnAddLabel").textContent = "Tambah Proker";
};

window.editItem = function (id) {
  const d = allData[id];
  editId = id;

  document.getElementById("judul").value = d.judul || "";
  document.getElementById("tanggal").value = d.tanggal || "";
  document.getElementById("waktu").value = d.waktu || "";
  document.getElementById("kategori").value = d.kategori || "";
  document.getElementById("deskripsi").value = d.deskripsi || "";
  document.getElementById("isAktif").value = d.isAktif ? "true" : "false";

  setFotoPreview(d.foto_proker || "");
  document.getElementById("fotoFile").value = "";

  document.getElementById("formCard").classList.add("show");
  document.getElementById("formTitle").textContent = "Edit Proker";
  document.getElementById("editBadge").style.display = "inline-flex";
  document.getElementById("saveBtnLabel").textContent = "Update Proker";
  document.getElementById("btnAddLabel").textContent = "Tutup Form";

  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
};

window.saveData = async function () {
  const fotoUrl = document.getElementById("foto").value.trim();

  const data = {
    judul: document.getElementById("judul").value.trim(),
    tanggal: document.getElementById("tanggal").value,
    waktu: document.getElementById("waktu").value,
    kategori: document.getElementById("kategori").value.trim(),
    foto_proker: fotoUrl,
    deskripsi: document.getElementById("deskripsi").value.trim(),
    isAktif: document.getElementById("isAktif").value === "true"
  };

  if (!data.judul) {
    showToast("Judul tidak boleh kosong!", "error");
    return;
  }

  // ✅ Cek ukuran Base64
  const dataSize = new Blob([JSON.stringify(data)]).size;
  if (dataSize > 900 * 1024) {
    showToast("Data terlalu besar! Kompres foto dulu.", "error");
    return;
  }

  try {
    if (editId) {
      await updateProker(editId, data);
      allData[editId] = { ...allData[editId], ...data }; // ✅ merge, bukan replace
      showToast("Proker berhasil diupdate! ✅", "success");
      cancelEdit();
      render();
    } else {
      await addProker(data);
      await loadData();
      showToast("Proker berhasil ditambahkan! ✅", "success");
      cancelEdit();
    }
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  }
};

window.toggleAktif = async function (id) {
  const current = allData[id].isAktif;
  try {
    await updateProker(id, { isAktif: !current });
    allData[id].isAktif = !current;
    render();
    showToast(`Proker ${!current ? "diaktifkan" : "dinonaktifkan"} ✅`, "success");
  } catch (err) {
    console.error("❌ Gagal toggle:", err);
    showToast("Gagal mengubah status!", "error");
  }
};

window.hapus = async function (id) {
  if (!confirm("Hapus proker ini?")) return;
  try {
    await deleteProker(id);
    delete allData[id];
    render();
    showToast("Proker berhasil dihapus!", "success");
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

// ===================== INIT =====================

loadData();