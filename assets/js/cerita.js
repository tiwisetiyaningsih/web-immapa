import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 cerita.js loaded");

const ceritaCol = collection(db, "cerita");

// ===================== STATE =====================
let allData = {};
let editId = null;
let filterMode = "semua";

// ===================== FIRESTORE FUNCTIONS =====================

async function getCerita() {
  const snap = await getDocs(ceritaCol);
  const result = {};

  snap.forEach(d => {
    result[d.id] = d.data();
  });

  return result;
}

async function addCerita(data) {
  const id = "cerita" + Date.now();
  await setDoc(doc(db, "cerita", id), data);
}

async function updateCerita(id, data) {
  await updateDoc(doc(db, "cerita", id), data);
}

async function deleteCerita(id) {
  await deleteDoc(doc(db, "cerita", id));
}

// ===================== TOGGLE AKTIF =====================

async function toggleCeritaAktif(id, currentStatus) {
  await updateDoc(doc(db, "cerita", id), {
    isAktif: !currentStatus
  });
}

// ===================== METRICS =====================

function updateMetrics() {
  const keys = Object.keys(allData);

  const aktif = keys.filter(k => allData[k].isAktif).length;

  const avg =
    keys.reduce((acc, k) => acc + (allData[k].bintang || 0), 0) /
    (keys.length || 1);

  const angkatanSet = new Set(
    keys.map(k => allData[k].angkatan).filter(Boolean)
  );

  document.getElementById("m-total").textContent = keys.length;
  document.getElementById("m-aktif").textContent = aktif;
  document.getElementById("m-rating").textContent = avg.toFixed(1);
  document.getElementById("m-angkatan").textContent = angkatanSet.size;
}

// ===================== RENDER TABLE =====================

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
    const stars = "★".repeat(d.bintang || 0);

    return `
      <tr>
        <td style="text-align:center;color:var(--muted);font-size:12px;font-weight:600">
          ${idx + 1}
        </td>

        <td>
          <div class="name-cell">${d.nama_pengulas}</div>
          <div class="sub-cell">${d.asal}</div>
        </td>

        <td class="ulasan-cell">${d.ulasan}</td>

        <td>
          <div class="stars-display">${stars}</div>
        </td>

        <td>${d.angkatan}</td>

        <td>
          <div style="display:flex;align-items:center;gap:8px">

            <button class="toggle-btn ${d.isAktif ? "on" : "off"}"
              onclick="toggleAktif('${key}', ${d.isAktif})"
              title="${d.isAktif ? "Nonaktifkan" : "Aktifkan"}">
            </button>

            <span class="badge ${d.isAktif ? "aktif" : "nonaktif"}">
              ${d.isAktif ? "Aktif" : "Non-aktif"}
            </span>

          </div>
        </td>

        <td>
          <button class="action-btn" onclick="editItem('${key}')">
            <i class="ti ti-edit"></i>
          </button>

          <button class="action-btn del" onclick="hapus('${key}')">
            <i class="ti ti-trash"></i>
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

// ===================== LOAD =====================

async function loadData() {
  try {
    allData = await getCerita();
    render();
  } catch (err) {
    console.error(err);
    showToast("Gagal load data", "error");
  }
}

// ===================== FORM =====================

window.toggleForm = function () {
  document.getElementById("formCard").classList.toggle("show");
};

window.cancelEdit = function () {
  editId = null;

  document.getElementById("nama_pengulas").value = "";
  document.getElementById("asal").value = "";
  document.getElementById("angkatan").value = "";
  document.getElementById("ulasan").value = "";
  document.getElementById("isAktif").value = "true";
};

// ===================== EDIT =====================

window.editItem = function (id) {
  const d = allData[id];
  editId = id;

  document.getElementById("nama_pengulas").value = d.nama_pengulas;
  document.getElementById("asal").value = d.asal;
  document.getElementById("angkatan").value = d.angkatan;
  document.getElementById("ulasan").value = d.ulasan;
  document.getElementById("isAktif").value = d.isAktif ? "true" : "false";

  document.getElementById("formCard").classList.add("show");
};

// ===================== SAVE =====================

window.saveData = async function () {
  const data = {
    nama_pengulas: document.getElementById("nama_pengulas").value,
    asal: document.getElementById("asal").value,
    angkatan: parseInt(document.getElementById("angkatan").value),
    ulasan: document.getElementById("ulasan").value,
    bintang: selectedRating,
    isAktif: document.getElementById("isAktif").value === "true"
  };

  try {
    if (editId) {
      await updateCerita(editId, data);
      allData[editId] = data;
    } else {
      await addCerita(data);
      await loadData();
    }

    cancelEdit();
    render();
    showToast("Berhasil disimpan", "success");
  } catch (err) {
    console.error(err);
    showToast("Gagal simpan", "error");
  }
};

// ===================== DELETE =====================

window.hapus = async function (id) {
  if (!confirm("Hapus cerita ini?")) return;

  try {
    await deleteCerita(id);
    delete allData[id];
    render();
    showToast("Berhasil dihapus", "success");
  } catch (err) {
    showToast("Gagal hapus", "error");
  }
};

// ===================== TOGGLE AKTIF =====================

window.toggleAktif = async function (id, currentStatus) {
  try {
    await toggleCeritaAktif(id, currentStatus);

    allData[id].isAktif = !currentStatus;
    render();

    showToast(
      `Cerita ${!currentStatus ? "diaktifkan" : "dinonaktifkan"} ✔`,
      "success"
    );
  } catch (err) {
    console.error(err);
    showToast("Gagal update status", "error");
  }
};

// ===================== FILTER =====================

window.filterData = function (mode, btn) {
  filterMode = mode;

  document.querySelectorAll(".filter-tab")
    .forEach(b => b.classList.remove("active"));

  btn.classList.add("active");

  render();
};

// ===================== STAR =====================

let selectedRating = 5;

document.querySelectorAll(".star-input i").forEach(star => {
  star.addEventListener("click", () => {
    selectedRating = parseInt(star.dataset.val);
    updateStars();
  });
});

function updateStars() {
  document.querySelectorAll(".star-input i").forEach(star => {
    star.classList.toggle("active", star.dataset.val <= selectedRating);
  });

  document.getElementById("starLabel").innerText =
    `${selectedRating} bintang`;
}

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

// ===================== INIT =====================

loadData();