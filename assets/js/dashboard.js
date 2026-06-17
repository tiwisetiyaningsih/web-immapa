import { db } from "./firebase-config.js";
import { auth } from "./firebase-config.js";
import { onAuthStateChanged } 
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("🔥 dashboard.js loaded");

// ===================== TOAST =====================

function showToast(msg, type = "success") {
  const toast = document.getElementById("toast");
  const icon  = document.getElementById("toastIcon");
  const msgEl = document.getElementById("toastMsg");
  if (!toast) return;

  toast.className = `toast ${type}`;
  icon.className  = `ti ${type === "success" ? "ti-check" : "ti-x"}`;
  msgEl.textContent = msg;

  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

// ===================== HELPERS =====================

async function countDocs(colName) {
  try {
    const snap = await getDocs(collection(db, colName));
    return snap.size;
  } catch (e) {
    console.error(`❌ Gagal hitung ${colName}:`, e);
    return 0;
  }
}

async function countAktif(colName) {
  try {
    const snap = await getDocs(collection(db, colName));
    let count = 0;
    snap.forEach(d => { if (d.data().isAktif === true) count++; });
    return count;
  } catch (e) {
    return 0;
  }
}

function set(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ===================== LOAD DASHBOARD =====================

async function loadDashboard() {
  try {
    const [
      totalProker, totalCerita, totalGaleri, totalKatalog,
      totalBidang, totalPrestasi, totalFaq, totalProkerAktif
    ] = await Promise.all([
      countDocs("proker"), countDocs("cerita"), countDocs("galeri"), countDocs("katalog"),
      countDocs("bidang"), countDocs("prestasi"), countDocs("faq"), countAktif("proker")
    ]);

    set("totalProker", totalProker);
    set("totalCerita", totalCerita);
    set("totalGaleri", totalGaleri);
    set("totalKatalog", totalKatalog);
    set("totalBidang", totalBidang);
    set("totalPrestasi", totalPrestasi);
    set("totalFaq", totalFaq);
    set("totalProkerAktif", totalProkerAktif);

    // Oprec
    try {
      const oprecSnap = await getDoc(doc(db, "oprec", "main_oprec"));
      const oprecData = oprecSnap.exists() ? oprecSnap.data() : null;
      const isOpen = oprecData?.isAktif === true;

      const statusEl = document.getElementById("statusOprec");
      const subEl    = document.getElementById("oprecSub");
      const iconEl   = document.getElementById("oprecIcon");

      if (statusEl) {
        statusEl.textContent = isOpen ? "OPEN" : "CLOSED";
        statusEl.className = `oprec-status ${isOpen ? "open" : "closed"}`;
      }
      if (subEl) subEl.textContent = isOpen
        ? "Pendaftaran anggota baru sedang dibuka"
        : "Pendaftaran anggota baru sedang ditutup";
      if (iconEl) {
        iconEl.style.background = isOpen ? "var(--green-bg)" : "var(--red-bg)";
        iconEl.innerHTML = isOpen
          ? `<i class="ti ti-door-enter" style="color:var(--green)"></i>`
          : `<i class="ti ti-door-off" style="color:var(--red)"></i>`;
      }
    } catch (e) {
      console.error("❌ Gagal load oprec:", e);
    }

    // Metrics
    await loadMetrics();

    console.log("✅ Dashboard loaded!");
  } catch (err) {
    console.error("❌ Gagal load dashboard:", err);
  }
}

// ===================== METRICS =====================

async function loadMetrics() {
  try {
    const snap = await getDoc(doc(db, "metrics", "main_metrics"));
    if (snap.exists()) {
      const m = snap.data();

      // Tampilan nilai
      set("jmlAnggota",           m.jml_anggota        ?? "—");
      set("jmlTahun",             m.jml_thnberdiri     ?? "—");
      set("jmlProkerAktif",       m.jml_prokerAktif    ?? "—");
      set("jmlTahunKepengurusan", m.tahun_kepengurusan ?? "—");
      set("jmlAlumni",            m.ttl_alumni         ?? "—");
      set("lokasiUkm",            m.lokasi_ukm         ?? "—");

      // Isi input form edit
      const inpAnggota   = document.getElementById("inp-anggota");
      const inpTahun     = document.getElementById("inp-tahun");
      const inpProkerAk  = document.getElementById("inp-proker-aktif");
      const inpTahunKep  = document.getElementById("inp-tahun-kepengurusan");
      const inpAlumni    = document.getElementById("inp-alumni");
      const inpLokasi    = document.getElementById("inp-lokasi-ukm");

      if (inpAnggota)  inpAnggota.value  = m.jml_anggota        ?? "";
      if (inpTahun)    inpTahun.value    = m.jml_thnberdiri     ?? "";
      if (inpProkerAk) inpProkerAk.value = m.jml_prokerAktif    ?? "";
      if (inpTahunKep) inpTahunKep.value = m.tahun_kepengurusan ?? "";
      if (inpAlumni)   inpAlumni.value   = m.ttl_alumni         ?? "";
      if (inpLokasi)   inpLokasi.value   = m.lokasi_ukm         ?? "";
    }
  } catch (e) {
    console.error("❌ Gagal load metrics:", e);
  }
}

// ===================== TOGGLE FORM =====================

window.toggleMetricsForm = function () {
  const form   = document.getElementById("metricsForm");
  const isOpen = form.style.display !== "none";
  form.style.display = isOpen ? "none" : "block";
  document.getElementById("editMetricsBtn").textContent = isOpen ? "✏️ Edit" : "Tutup";
};

// ===================== SAVE METRICS =====================

window.saveMetrics = async function () {
  const anggota   = parseInt(document.getElementById("inp-anggota").value);
  const tahun     = parseInt(document.getElementById("inp-tahun").value);
  const prokerAkt = parseInt(document.getElementById("inp-proker-aktif").value);
  const tahunKep  = document.getElementById("inp-tahun-kepengurusan").value.trim();
  const alumni    = parseInt(document.getElementById("inp-alumni").value);
  const lokasi    = document.getElementById("inp-lokasi-ukm").value.trim();

  if (isNaN(anggota) || isNaN(tahun) || isNaN(prokerAkt) || isNaN(alumni) || !tahunKep || !lokasi) {
    showToast("Semua field harus diisi dengan benar!", "error");
    return;
  }

  const btn = document.getElementById("saveMetricsBtn");
  btn.disabled = true;
  btn.textContent = "Menyimpan...";

  try {
    await updateDoc(doc(db, "metrics", "main_metrics"), {
      jml_anggota:        anggota,
      jml_thnberdiri:     tahun,
      jml_prokerAktif:    prokerAkt,
      tahun_kepengurusan: tahunKep,
      ttl_alumni:         alumni,
      lokasi_ukm:         lokasi,
    });

    // Update tampilan langsung
    set("jmlAnggota",           anggota);
    set("jmlTahun",             tahun);
    set("jmlProkerAktif",       prokerAkt);
    set("jmlTahunKepengurusan", tahunKep);
    set("jmlAlumni",            alumni);
    set("lokasiUkm",            lokasi);

    document.getElementById("metricsForm").style.display = "none";
    document.getElementById("editMetricsBtn").textContent = "✏️ Edit";

    showToast("Metrics berhasil diperbarui! ✅", "success");
  } catch (err) {
    console.error("❌ Gagal simpan metrics:", err);
    showToast("Gagal menyimpan metrics!", "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Simpan";
  }
};

// ===================== AUTH GUARD =====================

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
  } else {
    console.log("User login:", user.email);
    loadDashboard();
  }
});