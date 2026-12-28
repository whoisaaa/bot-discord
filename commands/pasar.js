const { EmbedBuilder } = require('discord.js');
const db = require('../database');

module.exports = {
    name: '!pasar',
    description: 'Melihat daftar item dijual',
    execute(message, args){
        const daftarDagangan = db.prepare('SELECT id, penjual_id, nama_item, jumlah, harga FROM pasar').all();
        if (daftarDagangan.length === 0){
            return(message.reply('Papan pasar masih kosong. Ketik !jual <item> <jumlah> <harga> untuk berjualan!'))
        }

        const teksPasar = daftarDagangan
        .map((item) => `**[ID: ${item.id}]** ${item.nama_item} (${item.jumlah}x) — **${item.harga} Koin** | Penjual: <@${item.penjual_id}>`)
        .join('\n');


        const pasarEmbed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle('Papan Pasar Server')
        .setDescription(`${teksPasar}`)
        .addFields()
        .setFooter({text: 'Ketik !beli <ID> untuk membeli barang'});

        message.reply({embeds: [pasarEmbed]});
    }
}