const db = require('../database');

module.exports = {
    name: '!lihatcatatan',
    description: 'Melihat isi catatan',
    execute(message, args) {
        const query = db.prepare('SELECT id, isi_catatan, dibuat_pada FROM catatan WHERE user_id = ?');
        const daftarCatatan = query.all(message.author.id);

        if (daftarCatatan.length === 0) {
            return(message.reply('Kamu belum memiliki catatan tersimpan.'))
        }

        const isiCatatan = daftarCatatan.map((item, index) => `${index + 1}. ${item.isi_catatan}`)
        .join('\n')

        message.reply(`Berikut catatan kamu: \n**${isiCatatan}**`)

    }
}