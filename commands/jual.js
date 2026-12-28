const db = require('../database');

module.exports = {
    name: '!jual',
    description: 'Menjual barang',
    execute(message, args){
        if(args.length < 4){
            return(message.reply('Pastikan formatnya lengkap! Contoh: **!jual batu 1 5**'))
        }
        const harga = parseInt(args[args.length - 1], 10);
        const jumlah = parseInt(args[args.length - 2], 10);
        const namaItemRaw = args.slice(1, args.length - 2).join(' ');
        if (isNaN(harga) || harga <= 0){
            return(message.reply('Masukkan harga yang valid'))
        }
        if (isNaN(jumlah) || jumlah <= 0){
            return(message.reply('Masukkan jumlah yang valid'))
        }

        const namaItemRapih = namaItemRaw
        .toLowerCase()
        .split(' ')
        .map((kata) => kata.charAt(0).toUpperCase() + kata.slice(1))
        .join(' ');

        const jumlahStok = db.prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?').get(message.author.id, namaItemRapih); 

        if (!jumlahStok || jumlahStok.jumlah < jumlah){
            return(message.reply('Jumlah stok yang kamu mau jual tidak cukup'));
        }
        db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
        .run(jumlah, message.author.id, namaItemRapih);

        db.prepare('INSERT INTO pasar (penjual_id, nama_item, jumlah, harga) VALUES (?, ?, ?, ?)')
        .run(message.author.id, namaItemRapih, jumlah, harga);

        message.reply(`Berhasil memajang **${jumlah} ${namaItemRapih}** di pasar seharga **${harga} Koin**!`)



    }
}