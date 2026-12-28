const db = require('../database');

module.exports = {
  name: '!pilihjob',
  description: 'Memilih atau mengganti profesi harian',
  execute(message, args) {
    const hariIni = new Date().toLocaleDateString('en-CA');
    const daftarProfesi = ['penambang', 'penebang', 'petani', 'peternak', 'pemburu'];
    const pilihanProfesi = args[1]?.toLowerCase();

    // 1. Cek apakah input valid menggunakan .includes()
    if (!pilihanProfesi || !daftarProfesi.includes(pilihanProfesi)) {
      return message.reply(
        `Pilih salah satu profesi yang tersedia: **${daftarProfesi.join(', ')}**.\nContoh: \`!pilihjob penambang\``
      );
    }

    // 2. Ambil data pemain dari database dengan = ? dan .get()
    const profesiUser = db
      .prepare('SELECT profesi, tanggal_ganti_job FROM pemain WHERE user_id = ?')
      .get(message.author.id);

    // 3. Jika pemain baru (belum ada di tabel pemain), langsung daftarkan
    if (!profesiUser) {
      db.prepare(
        'INSERT INTO pemain (user_id, nama, profesi, tanggal_ganti_job, terakhir_regen) VALUES (?, ?, ?, ?, ?)'
      ).run(message.author.id, message.author.username, pilihanProfesi, hariIni, Date.now());

      return message.reply(
        `Selamat datang! Karakter dibuat dengan profesi **${pilihanProfesi}** dan modal awal **100 Koin** & **100 Energi**.`
      );
    }


    // 4. Jika pemain lama, cek apakah sudah ganti job hari ini
    if (profesiUser.tanggal_ganti_job === hariIni) {
      return message.reply(
        `Kamu sudah memilih/mengganti profesi hari ini (**${profesiUser.profesi}**)! Tunggu pergantian hari (besok) untuk mengganti profesi lagi.`
      );
    }

    // 5. Jika sudah beda hari, perbarui profesi & reset alat kerja lama
    db.prepare('UPDATE pemain SET profesi = ?, tanggal_ganti_job = ?, punya_alat = 0 WHERE user_id = ?')
      .run(pilihanProfesi, hariIni, message.author.id);

    message.reply(`Profesi berhasil diganti menjadi **${pilihanProfesi}**! (Alat kerja profesi sebelumnya telah di-reset).`);
  },
};
