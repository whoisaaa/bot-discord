# Bot Discord Multifungsi & Sistem Verifikasi OTP

Bot Discord berbasis **Node.js** yang dibangun dengan arsitektur modular (*Command Handler*), dilengkapi integrasi API publik, penyimpanan data permanen menggunakan **SQLite**, serta sistem verifikasi akun menggunakan **OTP Email**.

## Fitur Utama
- **Sistem Verifikasi OTP Interaktif:** Menggunakan komponen UI Discord (*Embed, Button, & Modal*) yang terhubung dengan **Nodemailer** (SMTP Gmail) dan batas waktu kedaluwarsa 5 menit.
- **Manajemen Catatan Pribadi (CRUD SQLite):** Menyimpan (`!catat`), melihat (`!lihatcatatan`), dan menghapus catatan tugas (`!hapuscatatan`) secara persisten.
- **Informasi Gempa Real-Time:** Mengambil data gempabumi terkini beserta *Shakemap* langsung dari API terbuka BMKG (`!gempa`).
- **Utilitas & Mini-Game:** Kalkulator dasar (`!hitung`), batu-gunting-kertas (`!suit`), lempar dadu (`!dadu`), acak angka (`!roll`), dan lainnya.

## Teknologi yang Digunakan
- [Node.js](https://nodejs.org) (Runtime JavaScript)
- [Discord.js](https://js.org) (Library API Discord v14)
- `node:sqlite` (Database Relasional Lokal)
- [Nodemailer](https://nodemailer.com) (Pengiriman Email OTP)
