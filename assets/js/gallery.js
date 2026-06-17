import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🖼️ gallery.js loaded");

const galeriCol = collection(db, "galeri");
const MAX_AKTIF = 3;

let allData = {};
let editId = null;
let filterMode = "semua";

// ===================== TOAST =====================

function showToast(msg, type = "success") {
  const toast = document.getElementById("toast");
  const icon  = document.getElementById("toastIcon");
  const msgEl = document.getElementById("toastMsg");

  toast.className = `toast ${type}`;
  icon.className  = `ti ${type === "success" ? "ti-check" : "ti-x"}`;
  msgEl.textContent = msg;

  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

// ===================== FIRESTORE =====================

async function getGaleri() {
  const snap = await getDocs(galeriCol);
  const result = {};
  snap.forEach(d => { result[d.id] = d.data(); });
  return result;
}

async function addGaleri(data) {
  const id = "galeri" + Date.now();
  await setDoc(doc(db, "galeri", id), data);
}

async function updateGaleri(id, data) {
  await updateDoc(doc(db, "galeri", id), data);
}

async function deleteGaleri(id) {
  await deleteDoc(doc(db, "galeri", id));
}

// ===================== HELPER =====================

function countAktif() {
  return Object.values(allData).filter(d => d.isAktif).length;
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
    document.getElementById("foto_kegiatan").value = base64;
    document.getElementById("fotoPreview").innerHTML =
      `<img src="${base64}" style="width:100%;height:100%;object-fit:cover;border-radius:10px" alt="preview">`;
    showToast("Foto siap! ✅", "success");
  };
  reader.readAsDataURL(file);
};

function resetFotoPreview() {
  document.getElementById("fotoFile").value = "";
  document.getElementById("foto_kegiatan").value = "";
  document.getElementById("fotoPreview").innerHTML = `
    <div class="placeholder">
      <i class="ti ti-photo-off"></i>
      Preview foto akan muncul di sini
    </div>`;
}

function setFotoPreview(url) {
  if (!url) { resetFotoPreview(); return; }
  document.getElementById("foto_kegiatan").value = url;
  document.getElementById("fotoPreview").innerHTML =
    `<img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:10px" alt="preview">`;
}

// ===================== UI =====================

function updateMetrics() {
  const keys  = Object.keys(allData);
  const aktif = countAktif();

  document.getElementById("m-total").textContent    = keys.length;
  document.getElementById("m-aktif").textContent    = `${aktif}/${MAX_AKTIF}`;
  document.getElementById("m-nonaktif").textContent = keys.length - aktif;
}

function render() {
  updateMetrics();

  const tb = document.getElementById("tableData");
  const es = document.getElementById("emptyState");

  let keys = Object.keys(allData);
  if (filterMode === "aktif")    keys = keys.filter(k =>  allData[k].isAktif);
  if (filterMode === "nonaktif") keys = keys.filter(k => !allData[k].isAktif);

  if (keys.length === 0) { tb.innerHTML = ""; es.style.display = "block"; return; }
  es.style.display = "none";

  const aktifCount = countAktif();
  const aktifPenuh = aktifCount >= MAX_AKTIF;

  tb.innerHTML = keys.map((key, idx) => {
    const d = allData[key];

    const fotoHtml = d.foto_kegiatan
      ? `<img src="${d.foto_kegiatan}" style="width:52px;height:42px;object-fit:cover;border-radius:8px;border:1px solid var(--border)" onerror="this.style.display='none'" alt="foto">`
      : `<div style="width:52px;height:42px;border-radius:8px;border:1px solid var(--border);background:var(--bg);display:flex;align-items:center;justify-content:center"><i class="ti ti-photo-off" style="font-size:14px;color:var(--muted)"></i></div>`;

    // toggle nonaktif → disabled kalau slot penuh
    const isDisabled = !d.isAktif && aktifPenuh;
    const toggleTitle = d.isAktif
      ? (aktifCount === MAX_AKTIF ? `Nonaktifkan — slot akan berkurang (${aktifCount - 1}/${MAX_AKTIF})` : "Nonaktifkan")
      : aktifPenuh
        ? `Slot penuh (${MAX_AKTIF}/${MAX_AKTIF}) — nonaktifkan foto lain dulu`
        : "Aktifkan";

    return `
      <tr>
        <td style="color:var(--muted);font-size:12px;font-weight:600;text-align:center">${idx + 1}</td>
        <td>${fotoHtml}</td>
        <td><div class="judul-cell">${d.judul || "-"}</div></td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="toggle-btn ${d.isAktif ? "on" : "off"}"
              onclick="${isDisabled ? "void(0)" : `toggleAktif('${key}')`}"
              title="${toggleTitle}"
              style="${isDisabled ? "opacity:0.35;cursor:not-allowed" : ""}">
            </button>
            <span class="badge ${d.isAktif ? "aktif" : "nonaktif"}">${d.isAktif ? "Aktif" : "Non-aktif"}</span>
            ${isDisabled ? `<span style="font-size:10px;color:var(--amber);font-weight:600">Penuh</span>` : ""}
          </div>
        </td>
        <td style="white-space:nowrap">
          <button class="action-btn" onclick="editItem('${key}')" title="Edit"><i class="ti ti-edit"></i></button>
          <button class="action-btn del" onclick="hapus('${key}')" title="Hapus" style="margin-left:4px"><i class="ti ti-trash"></i></button>
        </td>
      </tr>`;
  }).join("");
}

async function loadData() {
  try {
    allData = await getGaleri();
    render();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data!", "error");
  }
}

// ===================== FORM =====================

window.toggleForm = function () {
  const fc = document.getElementById("formCard");
  if (fc.classList.contains("show")) {
    cancelEdit();
  } else {
    // Cek sebelum buka form: kalau mau tambah baru, warn kalau sudah 3 aktif
    fc.classList.add("show");
    document.getElementById("btnAddLabel").textContent = "Tutup Form";
    // Default status: aktif kalau belum penuh, nonaktif kalau sudah penuh
    if (countAktif() >= MAX_AKTIF) {
      document.getElementById("isAktif").value = "false";
    } else {
      document.getElementById("isAktif").value = "true";
    }
  }
};

window.cancelEdit = function () {
  editId = null;
  document.getElementById("judul").value   = "";
  document.getElementById("isAktif").value = "true";
  resetFotoPreview();

  document.getElementById("formTitle").textContent       = "Tambah Foto Baru";
  document.getElementById("editBadge").style.display     = "none";
  document.getElementById("saveBtnLabel").textContent    = "Simpan Foto";
  document.getElementById("formCard").classList.remove("show");
  document.getElementById("btnAddLabel").textContent     = "Tambah Foto";
};

window.editItem = function (id) {
  const d = allData[id];
  editId = id;

  document.getElementById("judul").value   = d.judul   || "";
  document.getElementById("isAktif").value = d.isAktif ? "true" : "false";
  setFotoPreview(d.foto_kegiatan || "");
  document.getElementById("fotoFile").value = "";

  document.getElementById("formCard").classList.add("show");
  document.getElementById("formTitle").textContent    = "Edit Foto";
  document.getElementById("editBadge").style.display  = "inline-flex";
  document.getElementById("saveBtnLabel").textContent = "Update Foto";
  document.getElementById("btnAddLabel").textContent  = "Tutup Form";

  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
};

window.saveData = async function () {
  const fotoUrl = document.getElementById("foto_kegiatan").value.trim();
  const isAktif = document.getElementById("isAktif").value === "true";
  const judul   = document.getElementById("judul").value.trim();

  if (!judul) { showToast("Judul tidak boleh kosong!", "error"); return; }

  const sebelumnyaAktif = editId ? (allData[editId]?.isAktif ?? false) : false;
  const aktifCount = countAktif();

  // Mau aktifkan tapi sudah penuh (dan ini bukan item yang sudah aktif sebelumnya)
  if (isAktif && !sebelumnyaAktif && aktifCount >= MAX_AKTIF) {
    showToast(`Slot aktif penuh! Maksimal ${MAX_AKTIF} foto aktif sekaligus.`, "error");
    return;
  }

  // Mau nonaktifkan item yang aktif → cek apakah ini akan buat aktif < 3
  // (tidak diblokir, hanya warning via toast setelah simpan)
  const akanJadiNonaktif = sebelumnyaAktif && !isAktif;

  const data = { judul, foto_kegiatan: fotoUrl, isAktif };

  try {
    if (editId) {
      await updateGaleri(editId, data);
      allData[editId] = data;
      if (akanJadiNonaktif) {
        showToast(`Foto dinonaktifkan. Foto aktif sekarang ${countAktif() - 1}/${MAX_AKTIF} — aktifkan foto lain!`, "error");
      } else {
        showToast("Foto berhasil diupdate! ✅", "success");
      }
    } else {
      await addGaleri(data);
      await loadData();
      showToast("Foto berhasil ditambahkan! ✅", "success");
    }
    cancelEdit();
    render();
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  }
};

window.toggleAktif = async function (id) {
  const current    = allData[id].isAktif;
  const aktifCount = countAktif();

  // Mau aktifkan tapi sudah penuh
  if (!current && aktifCount >= MAX_AKTIF) {
    showToast(`Slot penuh! Nonaktifkan salah satu foto dulu. (${MAX_AKTIF}/${MAX_AKTIF})`, "error");
    return;
  }

  try {
    await updateGaleri(id, { isAktif: !current });
    allData[id].isAktif = !current;
    render();

    const newCount = countAktif();
    if (!current) {
      // baru diaktifkan
      showToast(`Foto diaktifkan ✅ (${newCount}/${MAX_AKTIF})`, "success");
    } else {
      // baru dinonaktifkan
      if (newCount < MAX_AKTIF) {
        showToast(`Foto dinonaktifkan ⚠️ Aktif: ${newCount}/${MAX_AKTIF} — aktifkan foto lain!`, "error");
      } else {
        showToast(`Foto dinonaktifkan (${newCount}/${MAX_AKTIF})`, "success");
      }
    }
  } catch (err) {
    showToast("Gagal mengubah status!", "error");
  }
};

window.hapus = async function (id) {
  const wasAktif = allData[id].isAktif;
  if (!confirm("Hapus foto ini dari galeri?")) return;
  try {
    await deleteGaleri(id);
    delete allData[id];
    render();
    if (wasAktif) {
      showToast(`Foto dihapus ⚠️ Aktif: ${countAktif()}/${MAX_AKTIF} — aktifkan foto lain!`, "error");
    } else {
      showToast("Foto berhasil dihapus!", "success");
    }
  } catch (err) {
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