import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 katalog.js loaded");

const katalogCol = collection(db, "katalog");

let allData    = {};
let editId     = null;
let filterMode = "semua";
let viewMode   = "table";

// ===================== FIRESTORE =====================

async function getKatalog() {
  const snap = await getDocs(katalogCol);
  const result = {};
  snap.forEach(d => { result[d.id] = d.data(); });
  return result;
}

async function addKatalog(data) {
  const id = "produk" + Date.now();
  await setDoc(doc(db, "katalog", id), data);
}

async function updateKatalog(id, data) {
  await updateDoc(doc(db, "katalog", id), data);
}

async function deleteKatalog(id) {
  await deleteDoc(doc(db, "katalog", id));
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
    document.getElementById("gambar_produk").value = base64;

    const img = document.getElementById("imgPreview");
    img.src = base64;
    img.classList.add("show");

    showToast("Foto siap! ✅", "success");
  };
  reader.readAsDataURL(file);
};

function resetFotoPreview() {
  document.getElementById("fotoFile").value = "";
  document.getElementById("gambar_produk").value = "";
  const img = document.getElementById("imgPreview");
  img.src = "";
  img.classList.remove("show");
}

function setFotoPreview(url) {
  if (!url) { resetFotoPreview(); return; }
  document.getElementById("gambar_produk").value = url;
  const img = document.getElementById("imgPreview");
  img.src = url;
  img.classList.add("show");
}

// ===================== UI =====================

function formatRupiah(num) {
  if (!num && num !== 0) return "-";
  return "Rp" + Number(num).toLocaleString("id-ID");
}

function updateMetrics() {
  const keys     = Object.keys(allData);
  const aktif    = keys.filter(k => allData[k].isAktif);
  const nonaktif = keys.length - aktif.length;

  const avgHarga = aktif.length
    ? Math.round(aktif.reduce((sum, k) => sum + (Number(allData[k].harga_produk) || 0), 0) / aktif.length)
    : 0;

  document.getElementById("m-total").textContent    = keys.length;
  document.getElementById("m-aktif").textContent    = aktif.length;
  document.getElementById("m-nonaktif").textContent = nonaktif;
  document.getElementById("m-harga").textContent    = formatRupiah(avgHarga);
}

function getFilteredKeys() {
  const search = (document.getElementById("searchInput")?.value || "").toLowerCase().trim();
  let keys = Object.keys(allData);

  if (filterMode === "aktif")    keys = keys.filter(k =>  allData[k].isAktif);
  if (filterMode === "nonaktif") keys = keys.filter(k => !allData[k].isAktif);

  if (search) {
    keys = keys.filter(k => {
      const d = allData[k];
      return (d.nama_produk      || "").toLowerCase().includes(search)
          || (d.deskripsi_produk || "").toLowerCase().includes(search);
    });
  }

  return keys;
}

function thumbHtml(url, size = 48, radius = 10) {
  if (url) {
    return `<div class="prod-thumb" style="width:${size}px;height:${size}px;border-radius:${radius}px">
      <img src="${escAttr(url)}" alt="foto" onerror="this.parentElement.innerHTML='<i class=\\'ti ti-photo-off\\'></i>'">
    </div>`;
  }
  return `<div class="prod-thumb" style="width:${size}px;height:${size}px;border-radius:${radius}px">
    <i class="ti ti-photo-off"></i>
  </div>`;
}

function render() {
  updateMetrics();
  if (viewMode === "table") renderTable();
  else renderGrid();
}

function renderTable() {
  const tb   = document.getElementById("tableData");
  const es   = document.getElementById("emptyState");
  const keys = getFilteredKeys();

  if (keys.length === 0) { tb.innerHTML = ""; es.style.display = "block"; return; }
  es.style.display = "none";

  tb.innerHTML = keys.map((key, idx) => {
    const d    = allData[key];
    const desc = d.deskripsi_produk
      ? (d.deskripsi_produk.length > 45 ? d.deskripsi_produk.substring(0, 45) + "…" : d.deskripsi_produk)
      : "";

    return `
      <tr>
        <td style="color:var(--muted);font-size:12px;font-weight:600;text-align:center">${idx + 1}</td>
        <td>${thumbHtml(d.gambar_produk)}</td>
        <td>
          <div class="judul-cell">${escHtml(d.nama_produk || "-")}</div>
          <div class="sub-cell">${escHtml(desc)}</div>
        </td>
        <td><span class="harga-cell">${formatRupiah(d.harga_produk)}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="toggle-btn ${d.isAktif ? "on" : "off"}" onclick="toggleAktif('${key}')" title="${d.isAktif ? "Nonaktifkan" : "Aktifkan"}"></button>
            <span class="badge ${d.isAktif ? "aktif" : "nonaktif"}">${d.isAktif ? "Aktif" : "Non-aktif"}</span>
          </div>
        </td>
        <td style="white-space:nowrap">
          <button class="action-btn" onclick="editItem('${key}')" title="Edit"><i class="ti ti-edit"></i></button>
          <button class="action-btn del" onclick="hapus('${key}')" title="Hapus" style="margin-left:4px"><i class="ti ti-trash"></i></button>
        </td>
      </tr>`;
  }).join("");
}

function renderGrid() {
  const gv   = document.getElementById("gridView");
  const keys = getFilteredKeys();

  if (keys.length === 0) {
    gv.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="ti ti-shopping-cart-off"></i><p>Belum ada produk dalam katalog</p></div>`;
    return;
  }

  gv.innerHTML = keys.map(key => {
    const d    = allData[key];
    const desc = d.deskripsi_produk || "Tidak ada deskripsi";
    const imgHtml   = d.gambar_produk ? `<img src="${escAttr(d.gambar_produk)}" alt="foto" onerror="this.style.display='none';this.nextSibling.style.display='flex'">` : "";
    const noImgHtml = `<i class="ti ti-shopping-bag no-img" style="${d.gambar_produk ? "display:none" : ""}"></i>`;

    return `
      <div class="product-card">
        <div class="product-card-img">
          ${imgHtml}${noImgHtml}
          <div class="status-dot ${d.isAktif ? "on" : "off"}"></div>
        </div>
        <div class="product-card-body">
          <div class="product-card-name" title="${escAttr(d.nama_produk || "")}">${escHtml(d.nama_produk || "-")}</div>
          <div class="product-card-desc">${escHtml(desc)}</div>
          <div class="product-card-footer">
            <span class="product-card-price">${formatRupiah(d.harga_produk)}</span>
            <div class="product-card-actions">
              <button class="action-btn" onclick="toggleAktif('${key}')" title="${d.isAktif ? 'Nonaktifkan' : 'Aktifkan'}"><i class="ti ${d.isAktif ? 'ti-eye-off' : 'ti-eye'}"></i></button>
              <button class="action-btn" onclick="editItem('${key}')" title="Edit"><i class="ti ti-edit"></i></button>
              <button class="action-btn del" onclick="hapus('${key}')" title="Hapus"><i class="ti ti-trash"></i></button>
            </div>
          </div>
        </div>
      </div>`;
  }).join("");
}

async function loadData() {
  try {
    allData = await getKatalog();
    render();
  } catch (err) {
    console.error("❌ Gagal load data:", err);
    showToast("Gagal memuat data katalog!", "error");
  }
}

// ===================== VIEW TOGGLE =====================

window.setView = function (mode) {
  viewMode = mode;
  const tableView = document.getElementById("tableView");
  const gridView  = document.getElementById("gridView");
  const btnTable  = document.getElementById("btnTable");
  const btnGrid   = document.getElementById("btnGrid");

  if (mode === "table") {
    tableView.classList.remove("hide");
    gridView.classList.remove("show");
    btnTable.classList.add("active");
    btnGrid.classList.remove("active");
  } else {
    tableView.classList.add("hide");
    gridView.classList.add("show");
    btnTable.classList.remove("active");
    btnGrid.classList.add("active");
  }
  render();
};

// ===================== FORM =====================

window.toggleForm = function () {
  const fc = document.getElementById("formCard");
  if (fc.classList.contains("show")) {
    cancelEdit();
  } else {
    fc.classList.add("show");
    document.getElementById("btnAddLabel").textContent = "Tutup Form";
    document.getElementById("nama_produk").focus();
  }
};

window.cancelEdit = function () {
  editId = null;
  ["nama_produk", "harga_produk", "deskripsi_produk"].forEach(id => {
    document.getElementById(id).value = "";
  });
  document.getElementById("isAktif").value = "true";
  resetFotoPreview();

  document.getElementById("formTitle").textContent    = "Tambah Produk Baru";
  document.getElementById("editBadge").style.display  = "none";
  document.getElementById("saveBtnLabel").textContent = "Simpan Produk";
  document.getElementById("formCard").classList.remove("show");
  document.getElementById("btnAddLabel").textContent  = "Tambah Produk";
};

window.editItem = function (id) {
  const d = allData[id];
  editId  = id;

  document.getElementById("nama_produk").value      = d.nama_produk      || "";
  document.getElementById("harga_produk").value     = d.harga_produk     || "";
  document.getElementById("deskripsi_produk").value = d.deskripsi_produk || "";
  document.getElementById("isAktif").value          = d.isAktif ? "true" : "false";
  setFotoPreview(d.gambar_produk || "");
  document.getElementById("fotoFile").value = "";

  document.getElementById("formCard").classList.add("show");
  document.getElementById("formTitle").textContent    = "Edit Produk";
  document.getElementById("editBadge").style.display  = "inline-flex";
  document.getElementById("saveBtnLabel").textContent = "Update Produk";
  document.getElementById("btnAddLabel").textContent  = "Tutup Form";

  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
};

window.saveData = async function () {
  const nama = document.getElementById("nama_produk").value.trim();
  if (!nama) { showToast("Nama produk tidak boleh kosong!", "error"); return; }

  const harga = document.getElementById("harga_produk").value;
  const data  = {
    nama_produk:      nama,
    harga_produk:     harga !== "" ? Number(harga) : 0,
    gambar_produk:    document.getElementById("gambar_produk").value.trim(),
    deskripsi_produk: document.getElementById("deskripsi_produk").value.trim(),
    isAktif:          document.getElementById("isAktif").value === "true",
  };

  const btn = document.getElementById("saveBtnLabel");
  btn.textContent = "Menyimpan...";

  try {
    if (editId) {
      await updateKatalog(editId, data);
      allData[editId] = data;
      showToast("Produk berhasil diupdate! ✅", "success");
    } else {
      await addKatalog(data);
      await loadData();
      showToast("Produk berhasil ditambahkan! ✅", "success");
    }
    cancelEdit();
    render();
  } catch (err) {
    console.error("❌ Gagal simpan:", err);
    showToast("Gagal menyimpan data!", "error");
  } finally {
    btn.textContent = editId ? "Update Produk" : "Simpan Produk";
  }
};

window.toggleAktif = async function (id) {
  const current = allData[id].isAktif;
  try {
    await updateKatalog(id, { isAktif: !current });
    allData[id].isAktif = !current;
    render();
    showToast(`Produk ${!current ? "diaktifkan ✅" : "dinonaktifkan"}`, "success");
  } catch (err) {
    showToast("Gagal mengubah status!", "error");
  }
};

window.hapus = async function (id) {
  if (!confirm(`Hapus produk "${allData[id].nama_produk}"?`)) return;
  try {
    await deleteKatalog(id);
    delete allData[id];
    render();
    showToast("Produk berhasil dihapus!", "success");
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
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function escAttr(str = "") {
  return String(str).replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}

// ===================== INIT =====================

loadData();