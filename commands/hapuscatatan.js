const db = require('../database');

module.exports = {
    name: '!hapuscatatan',
    discraption: 'Menghapus catatan',
    execute(message, args) {
        const query = db.prepare('SELECT id, isi_catatan, dibuat_pada FROM catatan WHERE user_id = ?');
        const daftarCatatan = query.all(message.author.id);
        if (!args[1]){
            return(message.reply('Masukkan nomor urut catatan yang mau dihapus! Contohnya: **!hapuscatatan 1**'))
        }

        const nomorCatatan = parseInt(args[1], 10);

        if (isNaN(nomorCatatan)) {
            return(message.reply('Masukkan nomor catatan yang valid. Contohnya: **!hapuscatatan 1**'))
        }
        const catatanTerpilih = daftarCatatan[nomorCatatan - 1];

        if (!catatanTerpilih) {
            return(message.reply('Nomor catatan yang dipilih tidak ditemukan'))
        }

        const hapus = db.prepare('DELETE FROM catatan WHERE id = ? AND user_id = ?');
        hapus.run(catatanTerpilih.id, message.author.id);

        message.reply(`Catatan anda telah terhapus`)


    
    }
}