const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync('bot-data.db');

db.exec(`
    CREATE TABLE IF NOT EXISTS catatan(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    isi_catatan TEXT NOT NULL,
    dibuat_pada TEXT DEFAULT (datetime('now', 'localtime'))
    )
    `);

db.exec(`
    CREATE TABLE IF NOT EXISTS verifikasi (
        user_id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        kode_otp TEXT NOT NULL,
        expired_at INTEGER NOT NULL,
        status TEXT DEFAULT 'PENDING'
    )
    `);

// Tabel Game 1: Profil & Profesi Pemain
db.exec(`
  CREATE TABLE IF NOT EXISTS pemain (
    user_id TEXT PRIMARY KEY,
    nama TEXT NOT NULL,
    koin INTEGER DEFAULT 100,
    energi INTEGER DEFAULT 100,
    profesi TEXT DEFAULT NULL,
    tanggal_ganti_job TEXT DEFAULT '',
    punya_alat INTEGER DEFAULT 0,
    terakhir_kerja INTEGER DEFAULT 0
  )
`);
// Tambahkan di bawah CREATE TABLE IF NOT EXISTS pemain pada database.js
try {
  db.exec('ALTER TABLE pemain ADD COLUMN terakhir_regen INTEGER DEFAULT 0');
} catch (e) {
  // Diabaikan jika kolom terakhir_regen sudah ada sebelumnya
}


// Tabel Game 2: Tas / Inventori Barang Pemain
db.exec(`
  CREATE TABLE IF NOT EXISTS inventori (
    user_id TEXT NOT NULL,
    nama_item TEXT NOT NULL,
    jumlah INTEGER DEFAULT 0,
    PRIMARY KEY (user_id, nama_item)
  )
`);

// Tabel Game 3: Pasar / Perdagangan Antar Pemain
db.exec(`
  CREATE TABLE IF NOT EXISTS pasar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    penjual_id TEXT NOT NULL,
    nama_item TEXT NOT NULL,
    jumlah INTEGER NOT NULL,
    harga INTEGER NOT NULL
  )
`);

// Tambah kolom absen harian di tabel pemain
try {
  db.exec("ALTER TABLE pemain ADD COLUMN terakhir_daily TEXT DEFAULT ''");
} catch (e) {}

// Tabel baru khusus Misi Harian
db.exec(`
  CREATE TABLE IF NOT EXISTS misi_harian (
    user_id TEXT NOT NULL,
    kode_misi TEXT NOT NULL,
    tanggal TEXT NOT NULL,
    progres INTEGER DEFAULT 0,
    diklaim INTEGER DEFAULT 0,
    PRIMARY KEY (user_id, kode_misi, tanggal)
  )
`);

// Tambahan kolom Level & EXP Karakter
for (const sql of [
  'ALTER TABLE pemain ADD COLUMN level INTEGER DEFAULT 1',
  'ALTER TABLE pemain ADD COLUMN exp INTEGER DEFAULT 0',
]) {
  try {
    db.exec(sql);
  } catch (e) {}
}

// Tabel Level & EXP Tiap Profesi
db.exec(`
  CREATE TABLE IF NOT EXISTS level_profesi (
    user_id TEXT NOT NULL,
    profesi TEXT NOT NULL,
    level INTEGER DEFAULT 1,
    exp INTEGER DEFAULT 0,
    PRIMARY KEY (user_id, profesi)
  )
`);

// Tabel khusus Peralatan Pemain (Mendukung banyak alat, multi-slot, & durability individual)
db.exec(`
  CREATE TABLE IF NOT EXISTS peralatan_pemain (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    nama_alat TEXT NOT NULL,
    durability INTEGER NOT NULL,
    max_durability INTEGER NOT NULL,
    dipakai INTEGER DEFAULT 1
  )
`);

// Tambah kolom durability di tabel pasar (untuk jual-beli peralatan)
for (const sql of [
  'ALTER TABLE pasar ADD COLUMN durability INTEGER DEFAULT NULL',
  'ALTER TABLE pasar ADD COLUMN max_durability INTEGER DEFAULT NULL',
]) {
  try {
    db.exec(sql);
  } catch (e) {}
}

// Tambah kolom kondisi ('baru' / 'terpakai') agar alat bekas hasil repair tetap terbedakan
for (const sql of [
  "ALTER TABLE peralatan_pemain ADD COLUMN kondisi TEXT DEFAULT 'baru'",
  "ALTER TABLE pasar ADD COLUMN kondisi TEXT DEFAULT NULL",
]) {
  try {
    db.exec(sql);
  } catch (e) {}
}




module.exports = db;