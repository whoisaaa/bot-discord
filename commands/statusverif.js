const db = require('../database')

module.exports = {
    name: '!statusverif',
    desceripsi: 'Mengecek status verifikasi akun',
    execute(message, args) {
        const dataUser = db.prepare('SELECT * FROM verifikasi WHERE user_id = ?').get(message.author.id);

        if (!dataUser) {
            return(message.reply('Kamu belum pernah melakukan pendaftaran. Klik tombol verifikasi untuk mulai'))
        } else if (dataUser.status === 'PENDING') {
            return(message.reply('Status kamu masih **PENDING** untuk email **' + dataUser.email + '**. Silakan masukkan kode OTP yang dikirim ke emailmu.'))
        } else if (dataUser.status === 'VERIFIED') {
            return(message.reply('Akun kamu sudah **TERVERIFIKASI** dengan email **' + dataUser.email + '**.'))
        }

    }
}