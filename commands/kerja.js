const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');

module.exports = {
    name: '!kerja',
    description: 'Memulai bekerja',
    execute(message, args){
        const dataPemain = hitungRegenEnergi(message.author.id);

        if (!dataPemain || !dataPemain.profesi) {
            return(message.reply('Pilih profesi terlebih dahulu. **!pilihjob**'))
        }
        const jedaWaktu = 30000; // 30 detik
        const selisih = Date.now() - dataPemain.terakhir_kerja;
        if (selisih < jedaWaktu) {
            const sisaDetik = Math.ceil((jedaWaktu - selisih) / 1000);
            return message.reply(`Kamu masih kelelahan! Tunggu **${sisaDetik} detik** lagi untuk bekerja.`);
        }

        if (dataPemain.energi < 20){
            return message.reply(`Energi kamu habis`);
        }

        const hasilProfesi = {
        penambang: 'Besi',
        penebang: 'Kayu',
        petani: 'Tali Serat',
        peternak: 'Kulit',
        pemburu: 'Daging',
        };
        const itemDidapat = hasilProfesi[dataPemain.profesi];

        // Jika punya_alat === 1 dapat 3-4 item, jika 0 dapat 1-2 item
        const jumlahDidapat = dataPemain.punya_alat === 1
        ? Math.floor(Math.random() * 2) + 3
        : Math.floor(Math.random() * 2) + 1;

        db.prepare('UPDATE pemain SET energi = energi - 20, terakhir_kerja = ? WHERE user_id = ?')
        .run(Date.now(), message.author.id);

        db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
        `).run(message.author.id, itemDidapat, jumlahDidapat);

        message.reply(`Kamu mendapatkan  **${jumlahDidapat} ${itemDidapat}** dari bekerja \n Energi kamu sisa **${dataPemain.energi - 20}**`)
    }
}