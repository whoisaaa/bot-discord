const db = require('../database');

module.exports = {
  name: '!resetverif',
  description: 'Menghapus status verifikasi akun untuk keperluan uji coba',
  execute(message, args) {
    // Menghapus hanya baris milik user yang mengetik perintah di tabel 'verifikasi'
    const hapus = db.prepare('DELETE FROM verifikasi WHERE user_id = ?');
    const hasil = hapus.run(message.author.id);

    if (hasil.changes > 0) {
      message.reply('Data verifikasi Anda berhasil di-reset! Sekarang Anda bisa mengetes tombol verifikasi lagi.');
    } else {
      message.reply('Akun Anda memang belum terdaftar di tabel verifikasi.');
    }
  },
};
