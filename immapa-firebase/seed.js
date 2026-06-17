const admin = require("firebase-admin");
const serviceAccount = require("./web-immapa-firebase-adminsdk-fbsvc-e0111b8eae.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

const data = {

  // 📌 FAQ
  faq: {
    faq1: {
      pertanyaan: "Apa itu IMMAPA?",
      jawaban: "IMMAPA adalah organisasi mahasiswa...",
      isAktif: true
    }
  },

  // 📌 CONTACT (singleton)
  contact: {
    main_contact: {
      nama_cp: "IMMAPA",
      whatsapp: "628123456789",
      instagram: "@immapa",
      email: "immapa@gmail.com",
      youtube: "",
      tiktok: "",
      spotify: "",
      line: ""
    }
  },

  // 📌 CERITA
  cerita: {
    cerita1: {
      bintang: 5,
      ulasan: "Kegiatan sangat bermanfaat",
      nama_pengulas: "Budi",
      angkatan: 2023,
      asal: "Bandung",
      isAktif: true
    }
  },

  // 📌 GALERI
  galeri: {
    galeri1: {
      judul: "LDK 2025",
      foto_kegiatan: "url_foto",
      isAktif: true
    }
  },

  // 📌 MEDIA (singleton)
  media: {
    main_media: {
      video_profil: "https://youtube.com/...",
      podcast: "https://spotify.com/..."
    }
  },

  // 📌 PROKER
  proker: {
    main_proker: {
        proker1: {
        judul: "Seminar AI",
        foto_proker: "url",
        tanggal: "2026-05-01",
        waktu: "19:00",
        kategori: "seminar",
        deskripsi: "Penjelasan kegiatan",
        isAktif: true
        }
    }
  },

  // 📌 BIDANG
  bidang: {
    bidang1: {
      nama_bidang: "Kominfo",
      deskripsi_bdg: "Mengelola media sosial",
      isAktif: true
    }
  },

  // 📌 PRESTASI
  prestasi: {
    prestasi1: {
      nama_penghargaan: "Juara 1 Nasional",
      keterangan: "Lomba organisasi",
      isAktif: true
    }
  },

  // 📌 METRICS (singleton)
  metrics: {
    main_metrics: {
      jml_anggota: 120,
      jml_thnberdiri: 2010,
      jml_prokerAktif: 8
    }
  },

  // 📌 STRUKTURAL (singleton)
  struktural: {
    main_struktural: {
      ketua_umum: "Nama",
      wakil_ketua: "Nama",
      sekre_1: "Nama",
      sekre_2: "Nama",
      bendahara_1: "Nama",
      bendahara_2: "Nama",
      sekre_jendral_1: "Nama",
      sekre_jendral_2: "Nama",
      divisi_internal: "Nama",
      divisi_eksternal: "Nama",
      divisi_kominfo: "Nama",
      divisi_pengmas: "Nama",
      divisi_senbud: "Nama",
      divisi_biskre: "Nama"
    }
  },

  // 📌 KATALOG
  katalog: {
    produk1: {
      nama_produk: "Kaos IMMAPA",
      harga_produk: 50000,
      gambar_produk: "url",
      deskripsi_produk: "Kaos official",
      isAktif: true
    }
  },

  // 📌 KERJASAMA (singleton)
  kerjasama: {
    main_kerjasama: {
      guidebook: "url_pdf",
      link_kerjasama: "https://..."
    }
  },

  // 📌 OPREC (singleton + array step)
  oprec: {
    main_oprec: {
      link_oprec: "https://form.com",
      dokumen_yang_diperlukan: "CV, KTP",
      alur_pendaftaran: [
        {
          step: 1,
          judul: "Pendaftaran",
          deskripsi: "Isi form online"
        },
        {
          step: 2,
          judul: "Seleksi",
          deskripsi: "Verifikasi data"
        }
      ],
      syarat_umum: "Mahasiswa aktif",
      isAktif: true
    }
  }

};

async function seed() {
  for (const [collection, docs] of Object.entries(data)) {
    for (const [docId, value] of Object.entries(docs)) {
      await db.collection(collection).doc(docId).set(value);
      console.log(`✔ Uploaded ${collection}/${docId}`);
    }
  }

  console.log("🔥 ALL DATA IMMAPA SUCCESS UPLOADED!");
}

seed();