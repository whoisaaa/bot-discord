# NusaNiaga — Bot Game Ekonomi & Perdagangan Discord

**NusaNiaga** adalah bot simulasi ekonomi berbasis pemain (*player-driven economy*) di Discord yang dibangun dengan Node.js, Discord.js, SQLite, dan integrasi Google Gemini AI. Tidak ada toko sistem (NPC)—seluruh bahan baku dan peralatan di pasar murni dihasilkan, ditempa, dan diperdagangkan oleh sesama pemain.

---

## Fitur Utama

* **Ekosistem 6 Profesi Saling Bergantung**
  Setiap pemain memilih **1 profesi per hari** (*Penambang*, *Penebang Kayu*, *Petani*, *Peternak*, *Pemburu*, dan *Penempa*). Setiap profesi menghasilkan sumber daya berbeda yang dibutuhkan oleh profesi lainnya.
* **Sistem Ketahanan Peralatan (*Durability*) & Bengkel Tempa**
  Peralatan memiliki tingkat ketahanan individual (*Baru* vs *Terpakai*), dukungan multi-slot peralatan, serta profesi **Penempa (*Blacksmith*)** khusus untuk menempa peralatan tingkat besi.
* **Papan Pasar Berbasis Pemain (*Player-Driven Market*)**
  Harga jual bebas ditentukan oleh pemain, otomatis diurutkan dari harga paling murah, dilengkapi filter kategori (*Bahan Baku* & *Peralatan*), serta sistem paginasi 10 item per halaman.
* **Narasi Kerja Otomatis dengan Google Gemini AI**
  Setiap aktivitas bekerja menghasilkan narasi *roleplay* singkat yang dinamis dengan durasi kerja dan *cooldown* yang seimbang.
* **Sistem Level Karakter, Level Profesi, & Misi Harian Bertingkat**
  Kenaikan level karakter dan profesi dari setiap aktivitas, regenerasi energi otomatis, pemulihan energi (*Makan Daging* & *Penginapan*), serta 9 misi harian dalam 3 kategori.
* **Asisten Tanya Jawab AI (`!tanya`)**
  Perintah diskusi langsung dengan Google Gemini AI di dalam server Discord.

---

## Daftar Perintah

| Perintah | Deskripsi |
| :--- | :--- |
| `!setupgame` | Menampilkan panel menu interaktif utama permainan **NusaNiaga**. |
| `!help` | Menampilkan panduan singkat dan daftar perintah yang tersedia. |
| `!tanya <pertanyaan>` | Bertanya langsung kepada asisten AI Google Gemini. |
| `!halo` | Mengecek status respons dan koneksi bot. |

---

## Teknologi yang Digunakan

* **Runtime:** Node.js (v22+) dengan modul bawaan `node:sqlite`
* **Library Discord:** `discord.js` (v14)
* **Integrasi AI:** `@google/genai` (`gemini-3.5-flash-lite`)
* **Manajemen Environment:** `dotenv`

---

## Instalasi & Menjalankan Secara Lokal

1. **Kloning repositori ini:**
   ```bash
   git clone https://github.com
   cd bot-discord
