const db = require('../database');

module.exports = {
    name: '!catat',
    description: 'Menyimpan catatan tugas ke database',
    execute(message, args) {
        const isiCatatan = args.slice(1).join(' ');

        if(!isiCatatan) {
            return message.reply(`Tulis catatan yang ingin disimpan! Contoh: '!catat Kerjakan laporan KP bab 2'`);
        }
        const insert = db.prepare('INSERT INTO catatan (user_id, isi_catatan) VALUES (?, ?)');

        insert.run(message.author.id, isiCatatan);

        message.reply(`Catatan berhasil disimpan ke database:\n "${isiCatatan}"`);
    },
}