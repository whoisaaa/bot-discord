const db = require('../database');

module.exports = {
    name: '!verifikasi',
    desceripsi: 'Melakukan verifikasi',
    execute(message, args) {
        if (!args[1]) {
            return(message.reply('Masukkan 6 digit kode OTP! Contoh **!verifikasi 123456**'))
        }

        const dataUser = db.prepare('SELECT * FROM verifikasi WHERE user_id = ?').get(message.author.id);

        if (!dataUser){
            return(message.reply('Silahkan melakukan pendaftaran terlebih dahulu, Gunakan perintah **!daftar**'))
        } else if (dataUser.status === 'VERIFIED') {
            return(message.reply('Akun anda telah terverifikasi'))
        }else if (Date.now() > dataUser.expired_at) {
            return(message.reply('Kode OTP sudah kadaluwarsa (lewat 5 menit)! Silahkan mendaftar ulang.'))
        }else if (args[1] !== dataUser.kode_otp) {
            return(message.reply('Kode OTP salah! Periksa kembali email anda'))
        }

        db.prepare("UPDATE verifikasi SET status = 'VERIFIED' WHERE user_id = ?").run(message.author.id);

        message.reply('Akun discord anda berhasil terverifikasi')
    }
}