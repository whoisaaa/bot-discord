const db = require('../database');

const daftarMisi = [
  // Kategori 1: Kerja
  { kode: 'kerja_5', kategori: 'Kerja', nama: 'Bekerja 5x', target: 5, hadiah: 50, exp: 25, tipe: 'kerja' },
  { kode: 'kerja_10', kategori: 'Kerja', nama: 'Bekerja 10x', target: 10, hadiah: 120, exp: 50, tipe: 'kerja' },
  { kode: 'kerja_20', kategori: 'Kerja', nama: 'Bekerja 20x', target: 20, hadiah: 300, exp: 100, tipe: 'kerja' },

  // Kategori 2: Dagangan Terjual (Dihitung saat barang dibeli pemain lain!)
  { kode: 'terjual_1', kategori: 'Dagangan Terjual', nama: 'Dagangan Terjual 1x', target: 1, hadiah: 40, exp: 20, tipe: 'terjual' },
  { kode: 'terjual_3', kategori: 'Dagangan Terjual', nama: 'Dagangan Terjual 3x', target: 3, hadiah: 130, exp: 50, tipe: 'terjual' },
  { kode: 'terjual_5', kategori: 'Dagangan Terjual', nama: 'Dagangan Terjual 5x', target: 5, hadiah: 250, exp: 90, tipe: 'terjual' },

  // Kategori 3: Pembelian di Pasar
  { kode: 'beli_1', kategori: 'Pembelian', nama: 'Beli Barang 1x', target: 1, hadiah: 40, exp: 20, tipe: 'beli' },
  { kode: 'beli_3', kategori: 'Pembelian', nama: 'Beli Barang 3x', target: 3, hadiah: 130, exp: 50, tipe: 'beli' },
  { kode: 'beli_5', kategori: 'Pembelian', nama: 'Beli Barang 5x', target: 5, hadiah: 250, exp: 90, tipe: 'beli' },

  { kode: 'kerja_5', kategori: 'Aktivitas', nama: 'Tempa 5x', target: 5, hadiah: 50, exp: 25, tipe: 'kerja' },
  { kode: 'kerja_10', kategori: 'Aktivitas', nama: 'Tempa 10x', target: 10, hadiah: 120, exp: 50, tipe: 'kerja' },
  { kode: 'kerja_20', kategori: 'Aktivitas', nama: 'Tempa 20x', target: 20, hadiah: 300, exp: 100, tipe: 'kerja' },

];

function tambahProgresMisi(userId, tipeAksi) {
  const hariIni = new Date().toLocaleDateString('en-CA');
  const misiTerkait = daftarMisi.filter((m) => m.tipe === tipeAksi);

  const stmt = db.prepare(`
    INSERT INTO misi_harian (user_id, kode_misi, tanggal, progres, diklaim)
    VALUES (?, ?, ?, 1, 0)
    ON CONFLICT(user_id, kode_misi, tanggal) DO UPDATE SET progres = progres + 1
  `);

  for (const m of misiTerkait) {
    stmt.run(userId, m.kode, hariIni);
  }
}

module.exports = { daftarMisi, tambahProgresMisi };
