const db = require('../database');

const daftarMisi = [
  { kode: 'kerja_5', nama: '⚒️ Pekerja Rajin (Kerja 5x)', target: 5, hadiah: 50, tipe: 'kerja' },
  { kode: 'kerja_10', nama: '⚒️ Pekerja Keras (Kerja 10x)', target: 10, hadiah: 120, tipe: 'kerja' },
  { kode: 'kerja_20', nama: '⚒️ Mandor Utama (Kerja 20x)', target: 20, hadiah: 300, tipe: 'kerja' },
  { kode: 'jual_1', nama: '🏪 Pedagang Aktif (Jual Barang 1x)', target: 1, hadiah: 40, tipe: 'jual' },
  { kode: 'beli_1', nama: '🛒 Pembeli Cerdas (Beli Barang 1x)', target: 1, hadiah: 40, tipe: 'beli' },
];

// Fungsi untuk menambah progres semua misi yang bertipe sama (misal tipe: 'kerja')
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
