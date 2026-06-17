/**
 * user.js — IMMAPA Public Firebase Integration
 */

import { db } from "./firebase-config.js";
import {
  collection, doc,
  getDocs, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ═══════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════
function escHtml(s = "") {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fixGDriveUrl(url = "") {
  if (!url) return url;
  const m = url.match(/\/file\/d\/([^/]+)/);
  if (m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w800`;
  return url;
}

function extractYouTubeId(url = "") {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=))([\w-]{11})/);
  return m ? m[1] : null;
}

function extractSpotifyParts(url = "") {
  const m = url.match(/spotify\.com\/(show|episode|playlist|track)\/([A-Za-z0-9]+)/);
  return m ? { type: m[1], id: m[2] } : null;
}

function countUp(el, target) {
  if (!el) return;
  const dur = 1800, t0 = performance.now();
  (function tick(now) {
    const p    = Math.min((now - t0) / dur, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(ease * target);
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = target;
  })(t0);
}

// ─── helper: foto valid = http URL atau base64 ───
function isValidFoto(url = "") {
  return url && (url.startsWith("http") || url.startsWith("data:image"));
}


// ═══════════════════════════════════════════════
// 1. CONTACT
// ═══════════════════════════════════════════════
export async function loadContact() {
  try {
    const snap = await getDoc(doc(db, "contact", "main_contact"));
    if (!snap.exists()) return {};

    const d = snap.data();

    // =========================
    // EMAIL
    // =========================
    if (d.email) {
      document.querySelectorAll(".footer-email").forEach(el => {
        el.textContent = d.email;
      });

      document.querySelectorAll(".email-link").forEach(a => {
        a.href = `mailto:${d.email}`;
      });
    }

    // =========================
    // WHATSAPP
    // =========================
    if (d.whatsapp) {
      const wa = String(d.whatsapp).replace(/\D/g, "");

      document.querySelectorAll(".footer-wa").forEach(el => {
        el.textContent = "+" + wa;
      });

      document.querySelectorAll(".btn-wa-contact, #ctaContact").forEach(btn => {
        btn.addEventListener("click", e => {
          e.preventDefault();
          window.open(`https://wa.me/${wa}`, "_blank");
        });
      });
    }

    // =========================
    // INSTAGRAM
    // =========================
    if (d.instagram) {
      const ig = d.instagram.replace("@", "");

      document.querySelectorAll('[aria-label="Instagram"]').forEach(a => {
        a.href = `https://instagram.com/${ig}`;
      });

      document.querySelectorAll(".instagram-handle").forEach(el => {
        el.textContent = `@${ig}`;
      });
    }

    // =========================
    // TIKTOK
    // =========================
    if (d.tiktok) {
      const tk = d.tiktok.replace("@", "");

      document.querySelectorAll('[aria-label="TikTok"]').forEach(a => {
        a.href = `https://www.tiktok.com/@${tk}`;
      });

      document.querySelectorAll(".tiktok-handle").forEach(el => {
        el.textContent = `@${tk}`;
      });
    }

    // =========================
    // YOUTUBE
    // =========================
    if (d.youtube) {
      document.querySelectorAll('[aria-label="YouTube"]').forEach(a => {
        a.href = d.youtube;
      });
    }

    // =========================
    // SPOTIFY
    // =========================
    if (d.spotify) {
      document.querySelectorAll('[aria-label="Spotify"]').forEach(a => {
        a.href = d.spotify;
      });
    }

    return d;

  } catch (e) {
    console.warn("contact load error:", e);
    return {};
  }
}


// ═══════════════════════════════════════════════
// 2. METRICS
// ═══════════════════════════════════════════════
export async function loadMetrics() {
  const bar = document.getElementById("statsBar");
  if (!bar) return;
  try {
    const snap = await getDoc(doc(db, "metrics", "main_metrics"));
    const d = snap.exists() ? snap.data() : {};
    const jmlAnggota = d.jml_anggota     || 350;
    const thnBerdiri = d.jml_thnberdiri  || 2009;
    const jmlProker  = d.jml_prokerAktif || 40;
    let fired = false;
    new IntersectionObserver((entries, obs) => {
      if (entries[0].isIntersecting && !fired) {
        fired = true;
        countUp(document.getElementById("sMember"), jmlAnggota);
        countUp(document.getElementById("sYears"),  thnBerdiri);
        countUp(document.getElementById("sProker"), jmlProker);
        obs.disconnect();
        const founded = document.getElementById("foundedYear");
        if (founded) {
          founded.textContent = thnBerdiri;
        }
      }
    }, { threshold: 0.25 }).observe(bar);
  } catch (e) {
    console.warn("metrics error:", e);
    const el = (id) => document.getElementById(id);
    if (el("sMember")) el("sMember").textContent = "350";
    if (el("sYears"))  el("sYears").textContent  = "2009";
    if (el("sProker")) el("sProker").textContent = "40";
  }
}


// ═══════════════════════════════════════════════
// 3. MEDIA
// ═══════════════════════════════════════════════
export async function loadMedia() {
  try {
    const snap = await getDoc(doc(db, "media", "main_media"));
    if (!snap.exists()) return;
    const d = snap.data();
    if (d.video_profil) {
      const ytId = extractYouTubeId(d.video_profil);
      if (ytId) document.querySelectorAll(".yt-embed-iframe").forEach(iframe => {
        iframe.src = `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1&color=white`;
      });
    }
    if (d.podcast) {
      const sp = extractSpotifyParts(d.podcast);
      if (sp) {
        document.querySelectorAll(".spotify-embed-iframe").forEach(iframe => {
          iframe.src = `https://open.spotify.com/embed/${sp.type}/${sp.id}?utm_source=generator&theme=0`;
        });
        document.querySelectorAll(".spotify-open-btn, [aria-label='Spotify']").forEach(a => { a.href = d.podcast; });
      }
    }
  } catch (e) { console.warn("media error:", e); }
}


// ═══════════════════════════════════════════════
// 4. PRESTASI
// ═══════════════════════════════════════════════
export async function loadPrestasi() {
  const area = document.getElementById("prestasiCards");
  if (!area) return;
  try {
    const snap = await getDocs(collection(db, "prestasi"));
    const items = [];
    snap.forEach(d => { if (d.data().isAktif) items.push(d.data()); });
    if (items.length === 0) { area.style.display = "none"; return; }
    const icons  = ["🏆", "🥇", "⭐", "🎖️", "🎗️"];
    const colors = ["y", "b", "g", "y", "b"];

    const positions = [
      "prestasi-1",
      "prestasi-2",
      "prestasi-3",
      "prestasi-4"
    ];

    area.innerHTML = items.slice(0, 4).map((p, i) => `
    <div class="fc ${positions[i]}">
        <div class="ci ${colors[i % colors.length]}">${icons[i % icons.length]}</div>
        <div>
          <div class="cl">Prestasi IMMAPA</div>
          <div class="cv">${escHtml(p.nama_penghargaan)}</div>
        </div>
      </div>`).join("");
  } catch (e) { console.warn("prestasi error:", e); area.style.display = "none"; }
}


// ═══════════════════════════════════════════════
// 5a. GALERI HOME — 3 foto aktif di section home (index.html)
//     Butuh elemen: #gHome0, #gHome1, #gHome2
// ═══════════════════════════════════════════════
export async function loadGaleriHome() {
  try {
    const snap = await getDocs(collection(db, "galeri"));
    const items = [];
    snap.forEach(d => { if (d.data().isAktif) items.push(d.data()); });

    const ids      = ["gHome0", "gHome1", "gHome2"];
    const captions = ["🎭 Pertunjukan Budaya", "🤝 Kumpul Keluarga Besar", "🌿 Pengabdian Masyarakat"];

    ids.forEach((id, i) => {
      const el = document.getElementById(id);
      if (!el) return;
      const data = items[i];
      // ✅ base64 + http URL keduanya valid
      if (data && isValidFoto(data.foto_kegiatan)) {
        el.innerHTML = `
          <img src="${escHtml(fixGDriveUrl(data.foto_kegiatan))}"
               style="width:100%;height:100%;object-fit:cover;display:block;filter:brightness(.85)"
               onerror="this.style.display='none'"/>
          <div class="g-caption">${escHtml(data.judul || captions[i])}</div>`;
      } else {
        el.innerHTML = `<div class="g-caption">${captions[i]}</div>`;
      }
    });
  } catch (e) { console.warn("galeri home error:", e); }
}


// ═══════════════════════════════════════════════
// 5b. GALERI DOKUMENTASI — grid di index.html
//     Butuh elemen: #dokGrid, #dokFooter, #dokShowMore
// ═══════════════════════════════════════════════
export async function loadGaleriDokumentasi() {
  const grid    = document.getElementById("dokGrid");
  const footer  = document.getElementById("dokFooter");
  const showBtn = document.getElementById("dokShowMore");
  if (!grid) return;
  try {
    const snap = await getDocs(collection(db, "galeri"));
    const items = [];
    snap.forEach(d => { if (d.data().isAktif) items.push(d.data()); });
    if (items.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--stats-label)">Belum ada dokumentasi.</div>`;
      return;
    }
    const INIT = 6;
    let expanded = false;
    const iob = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vis"); iob.unobserve(e.target); } });
    }, { threshold: 0.1 });
    function renderDok() {
      const visible = expanded ? items : items.slice(0, INIT);
      grid.innerHTML = visible.map((g, i) => `
        <div class="dok-item" style="transition-delay:${(i % INIT) * 0.04}s">
          ${isValidFoto(g.foto_kegiatan)
            ? `<img src="${escHtml(fixGDriveUrl(g.foto_kegiatan))}" alt="${escHtml(g.judul || "")}" loading="lazy">`
            : `<div style="width:100%;height:100%;background:linear-gradient(135deg,rgba(245,166,35,.12),rgba(245,166,35,.04));display:flex;align-items:center;justify-content:center;font-size:28px">🖼️</div>`
          }
          <div class="dok-overlay"></div>
        </div>`).join("");
      grid.querySelectorAll(".dok-item").forEach(el => iob.observe(el));
      if (footer && items.length > INIT) {
        footer.style.display = "flex";
        setTimeout(() => footer.classList.add("vis"), 50);
        if (showBtn) showBtn.textContent = expanded ? "Show Less" : "Show More";
      }
    }
    renderDok();
    if (showBtn) showBtn.addEventListener("click", () => { expanded = !expanded; renderDok(); });
  } catch (e) {
    console.warn("galeri dok error:", e);
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--stats-label)">Gagal memuat dokumentasi.</div>`;
  }
}


// ═══════════════════════════════════════════════
// 6. GALERI PAGE — gallery.html (full grid + lightbox)
//    Butuh elemen: #galleryGrid, #galleryFooter, #btnShowMore,
//                  #lightbox, #lbImg, #lbCaption, #lbCounter
// ═══════════════════════════════════════════════
export async function loadGaleriPage() {
  const grid = document.getElementById("galleryGrid");
  if (!grid) return;
  try {
    const snap = await getDocs(collection(db, "galeri"));
    const photos = [];
    snap.forEach(d => { photos.push({ ...d.data(), id: d.id }); });

    if (photos.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--stats-label)">Belum ada foto.</div>`;
      return;
    }

    const BATCH = 6;
    let shown = BATCH;
    let lbIndex = 0;

    const revObs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vis"); revObs.unobserve(e.target); } });
    }, { threshold: 0.06 });

    function renderGallery() {
      grid.innerHTML = "";
      const footer = document.getElementById("galleryFooter");
      photos.slice(0, shown).forEach((p, i) => {
        const item = document.createElement("div");
        item.className = "g-item" + (i === 0 ? " g-tall" : "");
        item.style.transitionDelay = (i % 3) * 0.07 + "s";

        // ✅ base64 + http URL keduanya valid
        const hasFoto = isValidFoto(p.foto_kegiatan);
        item.innerHTML = `
          ${hasFoto
            ? `<img src="${escHtml(fixGDriveUrl(p.foto_kegiatan))}" alt="${escHtml(p.judul || "")}"
                style="width:100%;height:100%;object-fit:cover;display:block"
                onerror="this.style.display='none'"/>`
            : `<div class="g-ph">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
               </div>`
          }
          <div class="g-caption">${escHtml(p.judul || "Foto IMMAPA")}</div>
          <div class="g-zoom">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
          </div>`;

        item.addEventListener("click", () => openLightbox(i));
        grid.appendChild(item);
        revObs.observe(item);
      });

      if (footer) {
        footer.style.display = shown >= photos.length ? "none" : "flex";
        if (shown < photos.length) setTimeout(() => footer.classList.add("vis"), 100);
      }
    }

    function openLightbox(index) {
      lbIndex = index; updateLightbox();
      document.getElementById("lightbox")?.classList.add("show");
      document.body.style.overflow = "hidden";
    }

    function updateLightbox() {
      const p = photos[lbIndex];
      if (!p) return;
      const img = document.getElementById("lbImg");
      if (img) img.src = p.foto_kegiatan || "";
      const cap = document.getElementById("lbCaption");
      if (cap) cap.textContent = p.judul || "";
      const cnt = document.getElementById("lbCounter");
      if (cnt) cnt.textContent = `${lbIndex + 1} / ${photos.length}`;
    }

    function closeLightbox() {
      document.getElementById("lightbox")?.classList.remove("show");
      document.body.style.overflow = "";
    }

    document.getElementById("lbClose")?.addEventListener("click", closeLightbox);
    document.getElementById("lightbox")?.addEventListener("click", e => { if (e.target === e.currentTarget) closeLightbox(); });
    document.getElementById("lbPrev")?.addEventListener("click", () => { lbIndex = (lbIndex - 1 + photos.length) % photos.length; updateLightbox(); });
    document.getElementById("lbNext")?.addEventListener("click", () => { lbIndex = (lbIndex + 1) % photos.length; updateLightbox(); });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape")     closeLightbox();
      if (e.key === "ArrowLeft")  { lbIndex = (lbIndex - 1 + photos.length) % photos.length; updateLightbox(); }
      if (e.key === "ArrowRight") { lbIndex = (lbIndex + 1) % photos.length; updateLightbox(); }
    });

    document.getElementById("btnShowMore")?.addEventListener("click", () => {
      shown += BATCH;
      document.getElementById("galleryFooter")?.classList.remove("vis");
      renderGallery();
    });

    renderGallery();
  } catch (e) {
    console.warn("galeri page error:", e);
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--stats-label)">Gagal memuat galeri.</div>`;
  }
}


// ═══════════════════════════════════════════════
// 7. CERITA
// ═══════════════════════════════════════════════
export async function loadCerita(iob) {
  const grid = document.getElementById("testiGrid");
  if (!grid) return;
  try {
    const snap = await getDocs(collection(db, "cerita"));
    const items = [];
    snap.forEach(d => { if (d.data().isAktif) items.push(d.data()); });
    if (items.length === 0) { grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--stats-label)">Belum ada testimoni.</div>`; return; }
    grid.innerHTML = items.slice(0, 3).map((c, i) => {
      const initials = (c.nama_pengulas || "??").split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
      const stars = "★".repeat(Math.min(c.bintang || 5, 5));
      return `
        <div class="testi-card" data-anim style="transition-delay:${i * 0.08}s">
          <div class="testi-stars">${stars}</div>
          <p class="testi-body">"${escHtml(c.ulasan)}"</p>
          <div class="testi-author">
            <div class="testi-avatar">${initials}</div>
            <div>
              <div class="testi-name">${escHtml(c.nama_pengulas)}</div>
              <div class="testi-role">Anggota · ${escHtml(c.asal || "")} · ${c.angkatan || ""}</div>
            </div>
          </div>
        </div>`;
    }).join("");
    if (iob) grid.querySelectorAll("[data-anim]").forEach(el => iob.observe(el));
  } catch (e) {
    console.warn("cerita error:", e);
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--stats-label)">Gagal memuat testimoni.</div>`;
  }
}


// ═══════════════════════════════════════════════
// 8. FAQ
// ═══════════════════════════════════════════════
export async function loadFaq(iob) {
  const list = document.getElementById("faqList");
  if (!list) return;
  try {
    const snap = await getDocs(collection(db, "faq"));
    const items = [];
    snap.forEach(d => { if (d.data().isAktif) items.push(d.data()); });
    if (items.length === 0) { list.innerHTML = `<div style="text-align:center;padding:20px;color:var(--stats-label)">Belum ada FAQ.</div>`; return; }
    list.innerHTML = items.map((f, i) => `
      <div class="faq-item" data-anim style="transition-delay:${i * 0.05}s">
        <button class="faq-q">
          ${escHtml(f.pertanyaan)}
          <svg class="faq-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="faq-a"><p>${escHtml(f.jawaban)}</p></div>
      </div>`).join("");
    list.querySelectorAll(".faq-q").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const isOpen = item.classList.contains("open");
        list.querySelectorAll(".faq-item.open").forEach(i => i.classList.remove("open"));
        if (!isOpen) item.classList.add("open");
      });
    });
    if (iob) list.querySelectorAll("[data-anim]").forEach(el => iob.observe(el));
  } catch (e) {
    console.warn("faq error:", e);
    list.innerHTML = `<div style="text-align:center;padding:20px;color:var(--stats-label)">Gagal memuat FAQ.</div>`;
  }
}


// ═══════════════════════════════════════════════
// 9. PROKER
// ═══════════════════════════════════════════════
export async function loadProker(opts = {}) {
  const grid  = document.getElementById("programGrid");
  const empty = document.getElementById("progEmpty");
  const limit = opts.limit || null;
  const modal = opts.modal || false;
  if (!grid) return;
  try {
    const snap = await getDocs(collection(db, "proker"));
    let items = [];
    snap.forEach(d => {
      const data = d.data();
      if (data.judul && data.isAktif) {
        items.push({ ...data, _id: d.id });
      } else if (!data.judul) {
        Object.values(data).forEach(sub => {
          if (sub && typeof sub === "object" && sub.judul && sub.isAktif) items.push(sub);
        });
      }
    });
    if (limit) items = items.slice(0, limit);
    if (currentFilter !== "semua") {
      items = items.filter(item =>
        item.kategori &&
        item.kategori.trim().toLowerCase() ===
        currentFilter.trim().toLowerCase()
      );
    }
    if (items.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--stats-label)">Belum ada program tersedia.</div>`;
      if (empty) empty.classList.add("show");
      return;
    }
    if (empty) empty.classList.remove("show");
    const revObs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vis"); revObs.unobserve(e.target); } });
    }, { threshold: 0.08 });
    grid.innerHTML = "";
    items.forEach((p, i) => {
      const card = document.createElement("div");
      card.className = "prog-card";
      card.style.transitionDelay = (i % 3) * 0.08 + "s";
      const gph = `gph-${i}`;
      // ✅ proker juga support base64
      const hasFoto = isValidFoto(p.foto_proker);
      card.innerHTML = `
        <div class="prog-thumb">
          <div class="prog-thumb-ph" id="${gph}">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" style="opacity:.18"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          </div>
          ${hasFoto ? `<img src="${escHtml(fixGDriveUrl(p.foto_proker))}" alt="${escHtml(p.judul)}"
              onload="this.style.display='block';document.getElementById('${gph}').style.display='none';"
              onerror="this.style.display='none';" style="display:none"/>` : ""}
        </div>
        <div class="prog-body">
          <span class="prog-tag">${escHtml(p.kategori || "Program")}</span>
          <h3 class="prog-title">${escHtml(p.judul)}</h3>
          <p class="prog-desc">${escHtml(p.deskripsi || "")}</p>
          <div class="prog-footer">
            ${modal
              ? `<button class="btn-detail" data-idx="${i}">Detail <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></button>`
              : `<a href="program.html" class="prog-detail">Detail →</a>`
            }
          </div>
        </div>`;
      if (modal) {
        card.addEventListener("click", () => openProkerModal(p));
        card.querySelector(".btn-detail")?.addEventListener("click", e => { e.stopPropagation(); openProkerModal(p); });
      }
      grid.appendChild(card);
      revObs.observe(card);
    });
  } catch (e) {
    console.warn("proker error:", e);
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--stats-label)">Gagal memuat program.</div>`;
  }
}

function openProkerModal(p) {
  const overlay = document.getElementById("modalOverlay");
  if (!overlay) return;
  const img = document.getElementById("modalPhotoImg");
  const ph  = document.getElementById("modalPhotoPh");
  if (img && ph) {
    if (isValidFoto(p.foto_proker)) {
      img.src = p.foto_proker;
      img.style.display = "none"; ph.style.display = "flex";
      img.onload  = () => { img.style.display = "block"; ph.style.display = "none"; };
      img.onerror = () => { img.style.display = "none";  ph.style.display = "flex"; };
    } else {
      img.style.display = "none"; ph.style.display = "flex";
    }
  }
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set("modalTag",     p.kategori  || "–");
  set("modalTitle",   p.judul     || "–");
  set("modalTanggal", p.tanggal   || "–");
  set("modalWaktu",   p.waktu     || "–");
  set("modalDesc",    p.deskripsi || "–");
  overlay.classList.add("show");
  document.body.style.overflow = "hidden";
}
let currentFilter = "semua";
document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {

    document.querySelectorAll(".filter-btn")
      .forEach(b => b.classList.remove("active"));

    btn.classList.add("active");

    currentFilter = btn.dataset.filter;

    loadProker({ modal: true }); // atau loadProker()
  });
});


// ═══════════════════════════════════════════════
// 10. OPREC
// ═══════════════════════════════════════════════
export async function loadOprec() {
  const openEl   = document.getElementById("openState");
  const closedEl = document.getElementById("closedState");
  if (!openEl && !closedEl) return;
  try {
    const snap = await getDoc(doc(db, "oprec", "main_oprec"));
    const cfg  = snap.exists() ? snap.data() : { isAktif: false };
    const ctaEl    = document.getElementById("ctaSection");
    const navOprec = document.getElementById("navOprec");
    if (cfg.isAktif) {
      if (openEl)   openEl.style.display   = "block";
      if (closedEl) closedEl.style.display = "none";
      if (ctaEl)    ctaEl.style.display    = "block";
      if (navOprec) navOprec.style.display = "list-item";
      const link = cfg.link_oprec || "#";
      const setHref = (id, href) => { const el = document.getElementById(id); if (el) el.href = href; };
      const setText = (id, val)  => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setHref("linkPendaftaran", link); setText("linkText", link);
      setText("syaratUmum", cfg.syarat_umum || "");
      setText("deadlineDate", cfg.deadline || "-");
      setHref("daftarBtn", link); setHref("ctaDaftarBtn", link);
      const doktags = document.getElementById("dokumenList");
      if (doktags) {
        doktags.innerHTML = "";
        const docs = Array.isArray(cfg.dokumen_yang_diperlukan)
          ? cfg.dokumen_yang_diperlukan
          : (cfg.dokumen_yang_diperlukan || "").split(",").map(s => s.trim()).filter(Boolean);
        docs.forEach(d => {
          const t = document.createElement("span");
          t.className = "doc-tag";
          t.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>${escHtml(d)}`;
          doktags.appendChild(t);
        });
      }
      const alurEl = document.getElementById("alurList");
      if (alurEl && Array.isArray(cfg.alur_pendaftaran)) {
        alurEl.innerHTML = "";
        cfg.alur_pendaftaran.forEach((step, i) => {
          alurEl.innerHTML += `
            <div class="alur-step">
              <div class="alur-left">
                <div class="alur-num">${step.step || i + 1}</div>
                <div class="alur-line"></div>
              </div>
              <div class="alur-body">
                <div class="alur-step-title">${escHtml(step.judul || step.title || "")}</div>
                <div class="alur-step-desc">${escHtml(step.deskripsi || step.desc || "")}</div>
              </div>
            </div>`;
        });
      }
    } else {
      if (openEl)   openEl.style.display   = "none";
      if (closedEl) closedEl.style.display = "block";
      if (ctaEl)    ctaEl.style.display    = "none";
      if (navOprec) navOprec.style.display = "none";
    }
  } catch (e) {
    console.warn("oprec error:", e);
    if (openEl)   openEl.style.display   = "none";
    if (closedEl) closedEl.style.display = "block";
  }
}


// ═══════════════════════════════════════════════
// 11. KERJASAMA
// ═══════════════════════════════════════════════
export async function loadKerjasama() {
  try {
    const snap = await getDoc(doc(db, "kerjasama", "main_kerjasama"));
    if (!snap.exists()) return;
    const d = snap.data();

    if (d.link_kerjasama) {
      document.querySelectorAll(".kerjasama-btn").forEach(btn => {
        btn.onclick = () => window.open(d.link_kerjasama, "_blank");
      });
    }
    if (d.guidebook) {
      document.querySelectorAll(".guidebook-btn").forEach(btn => {
        btn.onclick = () => window.open(d.guidebook, "_blank");
      });
    }
  } catch (e) {
    console.warn("kerjasama error:", e);
  }
}


// ═══════════════════════════════════════════════
// 12. STRUKTURAL
// ═══════════════════════════════════════════════
export async function loadStruktur() {
  try {
    const snap = await getDoc(doc(db, "struktural", "main_struktural"));
    if (!snap.exists()) return;
    const d = snap.data();
    const roleMap = {
      "Ketua Umum": d.ketua_umum, "Wakil Ketua": d.wakil_ketua,
      "Sekretaris I": d.sekre_1, "Sekretaris II": d.sekre_2,
      "Bendahara I": d.bendahara_1, "Bendahara II": d.bendahara_2,
      "Sekretaris Jendral I": d.sekre_jendral_1, "Sekretaris Jendral II": d.sekre_jendral_2,
      "Divisi Internal": d.divisi_internal, "Divisi Eksternal": d.divisi_eksternal,
      "Divisi Kominfo": d.divisi_kominfo, "Divisi Pengabdian": d.divisi_pengmas,
      "Divisi Seni Budaya": d.divisi_senbud, "Divisi Bisnis Kreatif": d.divisi_biskre,
    };
    document.querySelectorAll(".org-node").forEach(node => {
      const roleEl = node.querySelector(".org-role");
      const nameEl = node.querySelector(".org-name");
      if (!roleEl || !nameEl) return;
      const roleTxt = roleEl.textContent.trim();
      if (roleMap[roleTxt]) nameEl.textContent = roleMap[roleTxt];
    });
  } catch (e) { console.warn("struktur error:", e); }
}


// ═══════════════════════════════════════════════
// 13. KATALOG
// ═══════════════════════════════════════════════
export async function loadKatalog() {
  const grid = document.getElementById("catalogGrid") || document.querySelector(".catalog-grid, .products-grid");
  try {
    const cSnap = await getDoc(doc(db, "contact", "main_contact"));
    if (cSnap.exists() && cSnap.data().whatsapp) {
      const wa = String(cSnap.data().whatsapp).replace(/\D/g, "");
      window._immapaWA = wa;
      window.orderWA = function(namaProduk, harga) {
        const msg = `Halo Kak IMMAPA! 👋\n\nSaya ingin memesan produk berikut:\n\n📦 *Produk* : ${namaProduk}\n💰 *Harga*  : ${harga}\n\nBoleh info stok & cara pembayarannya? Terima kasih! 🙏\n\n_Kitorang Bisa, Kitorang Basodara_ 🌺`;
        window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, "_blank");
      };
    }
    const snap = await getDocs(collection(db, "katalog"));
    const items = [];
    snap.forEach(d => { if (d.data().isAktif !== false) items.push({ ...d.data(), id: d.id }); });
    if (!grid || items.length === 0) return;
    const revObs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vis"); revObs.unobserve(e.target); } });
    }, { threshold: 0.1 });
    grid.innerHTML = items.map((p, i) => {
      const hargaFmt = p.harga_produk ? "Rp " + Number(p.harga_produk).toLocaleString("id-ID") : "Hubungi Kami";
      return `
        <div class="product-card" data-anim style="transition-delay:${(i % 3) * 0.07}s">
          <div class="product-img-wrap">
            ${isValidFoto(p.gambar_produk)
              ? `<img src="${escHtml(p.gambar_produk)}" alt="${escHtml(p.nama_produk)}" loading="lazy">`
              : `<div class="product-img-ph">🛍️</div>`}
          </div>
          <div class="product-body">
            <h3 class="product-name">${escHtml(p.nama_produk)}</h3>
            <p class="product-desc">${escHtml(p.deskripsi_produk || "")}</p>
            <div class="product-footer">
              <span class="product-price">${hargaFmt}</span>
              <button class="btn-order" onclick="orderWA('${escHtml(p.nama_produk).replace(/'/g,"\\'")}','${hargaFmt}')">Pesan via WA</button>
            </div>
          </div>
        </div>`;
    }).join("");
    grid.querySelectorAll("[data-anim]").forEach(el => revObs.observe(el));
  } catch (e) { console.warn("katalog error:", e); }
}


// ═══════════════════════════════════════════════
// INIT COMMON
// ═══════════════════════════════════════════════
export function initCommon() {
  document.getElementById("themeBtn")?.addEventListener("click", () => {
    const r = document.documentElement;
    r.setAttribute("data-theme", r.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });
  const nb = document.getElementById("navbar");
  if (nb) {
    window.addEventListener("scroll", () => {
      nb.style.padding = scrollY > 40 ? "10px 52px" : "14px 52px";
    }, { passive: true });
  }
  const iob = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vis"); iob.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll("[data-anim],[data-anim-right],[data-anim-org],[data-anim-cta],[data-anim-side]").forEach(el => iob.observe(el));
  return iob;
}