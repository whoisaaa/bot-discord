const db = require('../database');

module.exports = {
    name: '!craft',
    description: 'Membuat alat bekerja',
    execute(message, args) {
        const resepAlat = {
        penambang: {
            namaAlat: 'Beliung',
            bahan: [
            { item: 'Kayu', jumlah: 2 },
            { item: 'Daging', jumlah: 2 },
            ],
        },
        penebang: {
            namaAlat: 'Kapak',
            bahan: [
            { item: 'Besi', jumlah: 2 },
            { item: 'Tali Serat', jumlah: 2 },
            ],
        },
        petani: {
            namaAlat: 'Cangkul',
            bahan: [
            { item: 'Besi', jumlah: 2 },
            { item: 'Kayu', jumlah: 2 },
            ],
        },
        peternak: {
            namaAlat: 'Ember & Kandang',
            bahan: [
            { item: 'Kayu', jumlah: 3 },
            { item: 'Tali Serat', jumlah: 2 },
            ],
        },
        pemburu: {
            namaAlat: 'Busur & Panah',
            bahan: [
            { item: 'Kayu', jumlah: 2 },
            { item: 'Kulit', jumlah: 2 },
            { item: 'Tali Serat', jumlah: 1 },
            ],
        },
        };

        const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(message.author.id);

        if(!pemain){
            return(message.reply('Lakukan **!pilihjob** terlebih dahulu'))
        }
        if(pemain.punya_alat === 1){
            return(message.reply('Kamu sudah memiliki alat kerja untuk profesimu saat ini!'))
        }

        const resep = resepAlat[pemain.profesi];

        for (const syarat of resep.bahan) {
        const cekTas = db
            .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
            .get(message.author.id, syarat.item);

        if (!cekTas || cekTas.jumlah < syarat.jumlah) {
            const daftarSyarat = resep.bahan.map((b) => `${b.jumlah} ${b.item}`).join(', ');
            return message.reply(
            `Bahan tidak cukup untuk membuat **${resep.namaAlat}**!\nSyarat bahan: **${daftarSyarat}**. Beli kekurangannya di \`!pasar\`.`
            );
        }
        }

        for (const syarat of resep.bahan) {
        db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
            .run(syarat.jumlah, message.author.id, syarat.item);
        }

        db.prepare('UPDATE pemain SET punya_alat = 1 WHERE user_id = ?').run(message.author.id);

        message.reply(`Selesai membuat **${resep.namaAlat}**, Sekarang hasil bekerja meningkat menjadi 3-4 item.`)



    }
}