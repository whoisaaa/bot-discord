const db = require('../database');

function hitungRegenEnergi(userId) {
  const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(userId);
  if (!pemain) return null;

  const sekarang = Date.now();

  // PERBAIKAN: Jika terakhir_regen masih 0 (akun lama), simpan waktu sekarang ke database sebagai titik awal
  if (!pemain.terakhir_regen || pemain.terakhir_regen === 0) {
    db.prepare('UPDATE pemain SET terakhir_regen = ? WHERE user_id = ?').run(sekarang, userId);
    pemain.terakhir_regen = sekarang;
    return pemain;
  }

  const menitBerlalu = Math.floor((sekarang - pemain.terakhir_regen) / 60000);

  if (menitBerlalu >= 1 && pemain.energi < 100) {
    const tambahanEnergi = menitBerlalu * 2;
    const energiBaru = Math.min(100, pemain.energi + tambahanEnergi);
    const waktuTerpakai = pemain.terakhir_regen + menitBerlalu * 60000;

    db.prepare('UPDATE pemain SET energi = ?, terakhir_regen = ? WHERE user_id = ?')
      .run(energiBaru, waktuTerpakai, userId);

    pemain.energi = energiBaru;
    pemain.terakhir_regen = waktuTerpakai;
  } else if (pemain.energi >= 100) {
    db.prepare('UPDATE pemain SET terakhir_regen = ? WHERE user_id = ?').run(sekarang, userId);
  }

  return pemain;
}

module.exports = { hitungRegenEnergi };
