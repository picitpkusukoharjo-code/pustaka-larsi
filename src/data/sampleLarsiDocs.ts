import type { LarsiDocument } from "../types/larsi";

export const HERO_IMAGE_URL = "/src/assets/images/larsi_hero_hospital_1797216198901.jpg";

export const SAMPLE_LARSI_DOCUMENTS: LarsiDocument[] = [
  {
    id: "sample-skp",
    slotIndex: 1,
    title: "Materi Contoh 1: Sasaran Keselamatan Pasien (SKP)",
    fileName: "Contoh_Standar_SKP_LARSI.pdf",
    source: "sample",
    subtitle: "6 Sasaran Keselamatan Pasien · Identifikasi, Komunikasi Efektif, Obat Waspada Tinggi, Tepat Operasi, Risiko Infeksi & Jatuh",
    totalPages: 4,
    addedAt: 1700000001000,
    pages: [
      {
        pageNumber: 1,
        heading: "SKP 1 & SKP 2: Identifikasi Pasien dan Komunikasi Efektif",
        hasFigures: true,
        images: [
          {
            id: "sample-skp-img-1",
            docId: "sample-skp",
            docTitle: "Materi Contoh 1: Sasaran Keselamatan Pasien (SKP)",
            pageNumber: 1,
            caption: "Ilustrasi perlengkapan keselamatan pasien: gelang identitas, baki obat terlabel, daftar tilik verifikasi, dan instrumen klinis.",
            dataUrl: "/src/assets/images/larsi_skp_safety_1797216198251.jpg",
            kind: "illustration",
          },
        ],
        paragraphs: [
          "SKP 1 (Mengidentifikasi Pasien dengan Benar): Rumah sakit menetapkan regulasi untuk menjamin ketepatan identifikasi pasien menggunakan minimal 2 (dua) dari 4 (empat) identitas: Nama Lengkap sesuai KTP, Tanggal Lahir, Nomor Rekam Medis, dan/atau Nomor Induk Kependudukan (NIK). Nomor kamar atau lokasi tempat tidur tidak boleh digunakan sebagai identitas pasien.",
          "Identifikasi wajib dilakukan secara aktif (meminta pasien atau keluarga menyebutkan nama dan tanggal lahir, lalu mencocokkan dengan gelang identitas) sebelum pemberian obat, transfusi darah atau produk darah, pengambilan sampel spesimen klinis, serta sebelum pelaksanaan tindakan diagnostik maupun terapeutik.",
          "SKP 2 (Meningkatkan Komunikasi yang Efektif): Pelaporan hasil kritis pemeriksaan penunjang dan serah terima pasien menggunakan metode terstruktur SBAR (Situation, Background, Assessment, Recommendation) serta konfirmasi TBAK (Tulis, Baca Ulang, Konfirmasi Kembali) untuk instruksi lisan atau via telepon.",
          "Setiap nilai kritis laboratorium atau radiologi wajib dilaporkan oleh petugas kepada Dokter Penanggung Jawab Pelayanan (DPJP) dalam rentang waktu kurang dari 30 menit dan dicatat lengkap pada formulir terintegrasi CPPT."
        ],
        rawText:
          "SKP 1 & SKP 2: Identifikasi Pasien dan Komunikasi Efektif. Rumah sakit menetapkan regulasi untuk menjamin ketepatan identifikasi pasien menggunakan minimal 2 dari 4 identitas: Nama Lengkap sesuai KTP, Tanggal Lahir, Nomor Rekam Medis, dan NIK. Nomor kamar tidak boleh digunakan. Identifikasi aktif dilakukan sebelum pemberian obat, transfusi darah, pengambilan spesimen, dan tindakan medis. SKP 2 komunikasi efektif menggunakan metode SBAR dan TBAK (Tulis, Baca Ulang, Konfirmasi Kembali). Pelaporan nilai kritis kurang dari 30 menit dicatat pada CPPT.",
      },
      {
        pageNumber: 2,
        heading: "SKP 3: Keamanan Obat-obatan yang Harus Diwaspadai (High-Alert)",
        hasFigures: false,
        images: [],
        paragraphs: [
          "Rumah sakit menyusun daftar obat yang perlu diwaspadai (High-Alert Medications), meliputi obat risiko tinggi (seperti insulin, heparin, kemoterapi), elektrolit konsentrat (KCl 7,46%, NaCl >0,9%, MgSO4 >50%, Natrium Bikarbonat), serta obat LASA / NORUM (Look Alike Sound Alike / Nama Obat Rupa Ucapan Mirip).",
          "Elektrolit konsentrat tidak boleh disimpan di unit perawatan pasien kecuali di unit khusus yang memerlukan tindakan segera (seperti IGD, ICU, atau Kamar Operasi) dengan pengamanan khusus, label merah bertuliskan High-Alert, serta prosedur double-check oleh dua petugas kompeten sebelum pemberian.",
          "Obat LASA disimpan dengan jarak terpisah, diberi stiker LASA berwarna kontras, dan menggunakan penulisan Tall Man Lettering pada rak penyimpanan serta sistem peresepan elektronik."
        ],
        rawText:
          "SKP 3 Keamanan Obat-obatan yang Harus Diwaspadai High-Alert Medications, elektrolit konsentrat KCl, NaCl pekat, MgSO4, dan obat LASA NORUM. Wajib dilakukan double-check oleh dua petugas sebelum pemberian, penandaan label High-Alert, dan penulisan Tall Man Lettering.",
      },
      {
        pageNumber: 3,
        heading: "SKP 4: Kepastian Tepat Lokasi, Tepat Prosedur, dan Tepat Pasien Operasi",
        hasFigures: false,
        images: [],
        paragraphs: [
          "Penandaan lokasi operasi (Site Marking) wajib dilakukan oleh dokter operator yang akan melaksanakan tindakan sebelum pasien dipindahkan ke kamar operasi, dengan melibatkan pasien dalam kondisi sadar apabila memungkinkan. Tanda yang digunakan harus seragam di seluruh rumah sakit (misalnya tanda panah atau lingkaran permanen yang tidak mudah luntur).",
          "Proses verifikasi pra-operasi menerapkan Daftar Tilik Keselamatan Bedah (Surgical Safety Checklist) yang terdiri atas tiga fase: Sign In (sebelum induksi anestesi), Time Out (tepat sebelum insisi kulit oleh seluruh tim bedah), dan Sign Out (sebelum pasien meninggalkan kamar operasi)."
        ],
        rawText:
          "SKP 4 Kepastian Tepat Lokasi, Tepat Prosedur, Tepat Pasien Operasi. Site Marking oleh dokter operator sebelum masuk kamar operasi. Surgical Safety Checklist meliputi fase Sign In, Time Out, dan Sign Out.",
      },
      {
        pageNumber: 4,
        heading: "SKP 5 & SKP 6: Pengurangan Risiko Infeksi & Risiko Pasien Jatuh",
        hasFigures: false,
        images: [],
        paragraphs: [
          "SKP 5 (Mengurangi Risiko Infeksi Terkait Pelayanan Kesehatan): Seluruh staf medis, non-medis, pasien, dan pengunjung diedukasi untuk menerapkan kebersihan tangan 6 langkah sesuai standar WHO pada 5 momen kebersihan tangan.",
          "SKP 6 (Mengurangi Risiko Cedera Pasien Akibat Jatuh): Penapisan risiko jatuh dilakukan pada saat asesmen awal rawat jalan dan rawat inap menggunakan skala yang tervalidasi (Morse Fall Scale untuk dewasa, Humpty Dumpty untuk anak, dan Ontario Modified Stratify untuk geriatri).",
          "Pasien dengan risiko tinggi jatuh dipasang penanda gelang atau klip kuning, tempat tidur dalam posisi terendah dengan pengaman sisi terpasang, bel panggil mudah dijangkau, serta edukasi keluarga terdokumentasi."
        ],
        rawText:
          "SKP 5 Pengurangan risiko infeksi melalui kebersihan tangan 6 langkah 5 momen WHO. SKP 6 Risiko pasien jatuh dengan Morse Fall Scale, Humpty Dumpty, penanda kuning, pengaman tempat tidur terpasang, dan edukasi keluarga.",
      },
    ],
  },
  {
    id: "sample-ppi",
    slotIndex: 2,
    title: "Materi Contoh 2: Pencegahan & Pengendalian Infeksi (PPI)",
    fileName: "Contoh_Panduan_PPI_LARSI.pdf",
    source: "sample",
    subtitle: "Kewaspadaan Standar · Kebersihan Tangan 5 Momen · APD · Pengelolaan Limbah & Sterilisasi CSSD",
    totalPages: 3,
    addedAt: 1700000002000,
    pages: [
      {
        pageNumber: 1,
        heading: "PPI 1 & Kebersihan Tangan (Hand Hygiene 5 Momen)",
        hasFigures: true,
        images: [
          {
            id: "sample-ppi-img-1",
            docId: "sample-ppi",
            docTitle: "Materi Contoh 2: Pencegahan & Pengendalian Infeksi (PPI)",
            pageNumber: 1,
            caption: "Ilustrasi komponen kewaspadaan standar PPI: dispenser hand rub berbasis alkohol, sarung tangan steril, dan masker bedah.",
            dataUrl: "/src/assets/images/larsi_ppi_hygiene_1797216198717.jpg",
            kind: "illustration",
          },
        ],
        paragraphs: [
          "Program Pencegahan dan Pengendalian Infeksi (PPI) bertujuan menurunkan risiko infeksi terkait pelayanan kesehatan (HAIs: Healthcare-Associated Infections) seperti VAP, IADP, ISK, dan IDO pada pasien maupun petugas rumah sakit.",
          "Lima Momen Kebersihan Tangan menurut WHO: (1) Sebelum menyentuh pasien, (2) Sebelum melakukan tindakan bersih atau aseptik, (3) Setelah terpapar atau berisiko terpapar cairan tubuh pasien, (4) Setelah menyentuh pasien, dan (5) Setelah menyentuh lingkungan di sekitar pasien.",
          "Durasi cuci tangan menggunakan cairan berbasis alkohol (hand rub) adalah 20 sampai 30 detik, sedangkan menggunakan sabun dan air mengalir (hand wash) selama 40 sampai 60 detik bila tangan tampak kotor atau setelah menangani pasien dengan infeksi pembentuk spora."
        ],
        rawText:
          "PPI Pencegahan dan Pengendalian Infeksi menurunkan HAIs VAP, IADP, ISK, IDO. Lima Momen Kebersihan Tangan WHO: sebelum menyentuh pasien, sebelum tindakan aseptik, setelah terpapar cairan tubuh, setelah menyentuh pasien, setelah menyentuh lingkungan pasien. Hand rub 20-30 detik, hand wash 40-60 detik.",
      },
      {
        pageNumber: 2,
        heading: "Penggunaan Alat Pelindung Diri (APD) & Etika Batuk",
        hasFigures: false,
        images: [],
        paragraphs: [
          "Pemilihan Alat Pelindung Diri (APD) disesuaikan dengan tingkat risiko paparan dan kewaspadaan transmisi (kontak, droplet, atau airborne). Urutan pemasangan (donning) dimulai dari gaun pelindung, masker atau respirator N95, pelindung mata/wajah, dan terakhir sarung tangan.",
          "Urutan pelepasan (doffing) APD yang benar untuk mencegah kontaminasi diri: lepas sarung tangan terlebih dahulu, lakukan kebersihan tangan, lepas pelindung mata/wajah, lepas gaun pelindung, lepas masker di luar ruang isolasi, lalu tutup dengan kebersihan tangan.",
          "Etika batuk diterapkan bagi petugas dan pengunjung: menutup mulut dan hidung dengan tisu atau lengan bagian dalam, membuang tisu ke tempat sampah infeksius, dan segera mencuci tangan."
        ],
        rawText:
          "Penggunaan APD sesuai transmisi kontak, droplet, airborne. Urutan pasang dan lepas donning doffing APD serta etika batuk.",
      },
      {
        pageNumber: 3,
        heading: "Pengelolaan Limbah Infeksius, Benda Tajam, dan CSSD",
        hasFigures: false,
        images: [],
        paragraphs: [
          "Pemilahan limbah medis dilakukan langsung di sumbernya: kantong kuning untuk limbah infeksius, kantong hitam untuk limbah domestik non-infeksius, kantong ungu untuk limbah sitotoksik, dan wadah tahan tusuk (safety box) untuk benda tajam atau jarum suntik (diisi maksimal 3/4 penuh).",
          "Dilarang keras melakukan recapping (menutup kembali jarum suntik bekas pakai dengan dua tangan). Pemrosesan ulang instrumen medis kritis dilakukan secara terpusat di Instalasi Sterilisasi Sentral (CSSD) melalui tahap dekontaminasi, pembersihan, pengemasan, sterilisasi berindikator kimia dan biologi, serta penyimpanan terkendali suhu dan kelembaban."
        ],
        rawText:
          "Pengelolaan limbah kantong kuning infeksius, hitam domestik, safety box benda tajam maksimal 3/4 penuh, larangan recapping jarum, dan sterilisasi sentral CSSD.",
      },
    ],
  },
  {
    id: "sample-mfk",
    slotIndex: 3,
    title: "Materi Contoh 3: Manajemen Fasilitas & Keselamatan (MFK)",
    fileName: "Contoh_Standar_MFK_LARSI.pdf",
    source: "sample",
    subtitle: "Keselamatan Kebakaran · Kode Darurat Rumah Sakit · B3 · Utilitas Listrik, Air & Gas Medis",
    totalPages: 3,
    addedAt: 1700000003000,
    pages: [
      {
        pageNumber: 1,
        heading: "MFK: Keselamatan Kebakaran (Code Red) & Penggunaan APAR",
        hasFigures: true,
        images: [
          {
            id: "sample-mfk-img-1",
            docId: "sample-mfk",
            docTitle: "Materi Contoh 3: Manajemen Fasilitas & Keselamatan (MFK)",
            pageNumber: 1,
            caption: "Ilustrasi tata ruang keselamatan fasilitas rumah sakit: penempatan APAR, jalur evakuasi darurat hijau, dan pos perawat.",
            dataUrl: "/src/assets/images/larsi_mfk_facility_1797216198963.jpg",
            kind: "illustration",
          },
        ],
        paragraphs: [
          "Setiap staf rumah sakit wajib memahami prosedur penanganan kebakaran awal menggunakan prinsip RACE (Rescue/selamatkan pasien, Alarm/bunyikan tanda bahaya dan aktifkan Code Red, Confine/tutup pintu dan matikan aliran gas medis atau listrik bila aman, Extinguish/padamkan api atau evakuasi).",
          "Penggunaan Alat Pemadam Api Ringan (APAR) mengikuti langkah TATS atau PASS: Tarik pin pengaman (Pull), Arahkan corong ke pangkal api (Aim), Tekan tuas pegangan (Squeeze), dan Sapukan dari sisi ke sisi (Sweep) mengikuti arah angin dengan jarak aman 2 sampai 3 meter.",
          "Jalur evakuasi, pintu darurat, serta titik kumpul (Assembly Point) harus bebas hambatan 24 jam, dilengkapi rambu keluar bercahaya (emergency exit sign) dan lampu darurat yang diperiksa rutin setiap bulan."
        ],
        rawText:
          "MFK Keselamatan Kebakaran Code Red, prinsip RACE Rescue Alarm Confine Extinguish, penggunaan APAR metode PASS atau TATS, jalur evakuasi dan titik kumpul bebas hambatan.",
      },
      {
        pageNumber: 2,
        heading: "Daftar Kode Darurat Rumah Sakit (Hospital Emergency Codes)",
        hasFigures: false,
        images: [],
        paragraphs: [
          "Code Red (Merah): Kebakaran atau munculnya asap dan bau terbakar di area rumah sakit.",
          "Code Blue (Biru): Kondisi henti jantung atau kegawatdaruratan medis yang membutuhkan tim resusitasi segera (respon tim kurang dari 5 menit di seluruh area rumah sakit).",
          "Code Pink (Merah Muda): Penculikan atau hilangnya bayi dan anak di lingkungan rumah sakit.",
          "Code Black (Hitam): Ancaman bom atau paket mencurigakan.",
          "Code Orange (Oranye): Evakuasi bencana massal atau tumpahan bahan berbahaya dan beracun (B3) skala besar."
        ],
        rawText:
          "Kode Darurat Rumah Sakit: Code Red kebakaran, Code Blue henti jantung kegawatdaruratan medis, Code Pink penculikan bayi anak, Code Black ancaman bom, Code Orange evakuasi bencana dan tumpahan B3.",
      },
      {
        pageNumber: 3,
        heading: "Pengelolaan B3, Spill Kit, dan Sistem Utilitas Kritis",
        hasFigures: false,
        images: [],
        paragraphs: [
          "Bahan Berbahaya dan Beracun (B3) wajib memiliki Lembar Data Keselamatan Bahan (LDKB / MSDS) yang mudah diakses di setiap unit pengguna, berlabel simbol bahaya standar, serta disimpan di lemari khusus tahan api atau berventilasi sesuai sifat kimianya.",
          "Setiap unit yang mengelola cairan tubuh atau bahan kimia wajib menyediakan Spill Kit (perangkat penanganan tumpahan) lengkap beserta petunjuk langkah pembersihan dan APD petugas.",
          "Sistem utilitas kritis meliputi pasokan air bersih (tersedia cadangan minimal 24 jam), listrik cadangan (genset otomatis menyala kurang dari 10 detik untuk area kritis seperti ICU, IGD, dan Kamar Operasi), serta sistem gas medis sentral yang dipantau tekanannya setiap pergantian shift."
        ],
        rawText:
          "Pengelolaan B3 dengan MSDS LDKB, ketersediaan Spill Kit, dan sistem utilitas kritis air cadangan 24 jam, listrik genset kurang dari 10 detik, serta pemantauan gas medis sentral.",
      },
    ],
  },
];
