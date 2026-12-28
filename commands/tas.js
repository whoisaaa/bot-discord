const { EmbedBuilder } = require('discord.js');
const { hitungRegenEnergi } = require('../utils/energi');
const db = require('../database');

module.exports = {
    name: '!tas',
    description: 'Melihat isi tas',
    execute(message, args){
        const pemain = hitungRegenEnergi(message.author.id);
        const daftarItem = db.prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ? AND jumlah > 0').all(message.author.id);
        
        const teksInventori = daftarItem.length > 0
        ? daftarItem.map((item) => `• **${item.nama_item}**: ${item.jumlah} buah`).join('\n')
        : 'Tas masih kosong.';


        const TasEmbed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle('Isi tas kamu')
        // .setDescription(` `)
        .addFields(
        { name: 'Profesi', value: `${pemain.profesi}`, inline: false },
        { name: 'Koin', value: `${pemain.koin}`, inline: false },
        { name: 'Energi', value: `${pemain.energi}` , inline: false },
        { name: 'Barang', value: `${teksInventori}` , inline: false},
        { name: 'Status Alat', value: `${pemain.punya_alat === 0 ? "Tidak punya alat" : "Punya alat"}`, inline: false },
        )

        message.reply({ embeds: [TasEmbed] });
    }
}