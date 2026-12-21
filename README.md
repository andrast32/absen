# Absensi QR — Portal Siswa

Aplikasi web absensi kelas berbasis **QR Code dinamis** dan **verifikasi selfie**, lengkap dengan leaderboard nilai, pembagian kelompok tugas, dan riwayat kehadiran pribadi.

---

## Ringkasan

**Absensi QR** adalah antarmuka sisi siswa yang ringan dan mobile-first. Seluruh data tersimpan langsung di **Google Sheets** melalui endpoint **Google Apps Script**, sehingga mudah di-deploy dan dikelola tanpa perlu server database terpisah.

> Catatan: Dashboard pengelola (guru) sengaja disimpan secara lokal untuk keamanan kredensial dan sesi kelas.

---

## Fitur Utama

| Fitur | Keterangan |
| --- | --- |
| **Scan QR Dinamis** | Memindai kode QR dari layar guru dengan validasi sesi aktif dan masa berlaku token. |
| **Verifikasi Selfie** | Pengambilan foto langsung dari kamera depan sebagai bukti kehadiran saat mengirim absen. |
| **Kunci Perangkat** | 1 perangkat hanya dapat digunakan 1 kali per sesi (`unlock_key` dinamis dari server). |
| **Riwayat & Nilai Saya** | Rekap cepat status kehadiran (**Hadir**, **Izin**, **Sakit**, **Alfa**) beserta riwayat nilai terbaru dari profil absen terakhir di perangkat. |
| **Daftar Kelompok** | Pengelompokan otomatis berdasarkan nama tugas dengan fitur pencarian nama siswa atau nomor kelompok. |
| **Leaderboard** | Peringkat **Nilai Kelompok** per tugas dan **Leaderboard Individu** (cakupan per kelas maupun seluruh kelas). |
| **Proteksi Layar Dasar** | Pencegahan klik kanan, pintasan salin/print, watermark tipis, dan auto-blur saat tab tidak aktif. |

---

## Tech Stack

* **Frontend:** React, Vite, Tailwind CSS
* **QR Scanner:** `html5-qrcode`
* **Icons & UI:** `lucide-react`, `sweetalert2`
* **Backend & Storage:** Google Apps Script Web App + Google Sheets + Google Drive (penyimpanan foto selfie)

---

## Cara Menjalankan di Lokal

1. **Clone repository**
```bash
git clone https://github.com/andrast32/absen.git
cd absen

```


2. **Install dependensi**
```bash
npm install

```


3. **Konfigurasi Environment**
Buat file `.env` di root proyek lalu isi dengan URL deployment Google Apps Script:
```env
VITE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec

```


4. **Jalankan server development**
```bash
npm run dev

```


5. **Build untuk produksi**
```bash
npm run build

```



---

## Struktur Singkat

```text
.
├── index.html
├── LICENSE
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx          # Logika utama portal siswa, scanner, kamera & menu
    ├── index.css        # Styling Tailwind CSS
    └── main.jsx

```

---

## Deploy ke Vercel

1. Hubungkan repository `andrast32/absen` ke dashboard **Vercel**.
2. Pada bagian **Settings → Environment Variables**, tambahkan:
* **Key:** `VITE_SCRIPT_URL`
* **Value:** URL exec Web App Google Apps Script kamu


3. Jalankan **Deploy** / **Redeploy**.

---

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT License](https://www.google.com/search?q=LICENSE).