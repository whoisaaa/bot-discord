const db = require('../database');

module.exports = {
    name: '!beli',
    description: 'Membeli item yang dijual',
    execute(message, args){
        if (!args[1]){
            return(message.reply('Masukkan ID barang yang kamu mau beli! Contoh: **!beli 1**'))
        }

        const idDagangan = Number(args[1]);
        if (isNaN(idDagangan)) {
            return(message.reply('Masukkan ID yang valid!'))
        }

        const dagangan = db.prepare('SELECT * FROM pasar WHERE id = ?').get(idDagangan);
        if (!dagangan) {
        return message.reply('ID dagangan tidak ditemukan atau sudah dibeli orang lain!');
        }
        if (dagangan.penjual_id === message.author.id) {
        return message.reply('Kamu tidak bisa membeli barang daganganmu sendiri!');
        }

        const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(message.author.id)

        if(!pemain){
            return(message.reply('Lakukan **!pilihjob** terlebih dahulu'))
        }
        if(pemain.koin < dagangan.harga){
            return(message.reply('Koin kamu tidak cukup!'))
        }

        db.prepare('UPDATE pemain SET koin = koin - ? WHERE user_id = ?').run(dagangan.harga, message.author.id);

        db.prepare('UPDATE pemain SET koin = koin + ? WHERE user_id = ?').run(dagangan.harga, dagangan.penjual_id);

        db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
        `).run(message.author.id, dagangan.nama_item, dagangan.jumlah);

        db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

        message.reply(`Selesai membeli **${dagangan.nama_item}** sebanyak **${dagangan.jumlah}** dengan harga **${dagangan.harga}**`)

    }
}