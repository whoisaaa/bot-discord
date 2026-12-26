const {EmbedBuilder} = require('discord.js')

module.exports = {
    name: '!help',
    execute(message) {
        const helpEmbed = new EmbedBuilder()
      .setColor(0x0099FF)
      .setTitle('Daftar Perintah Bot Latihan')
      .setDescription('Berikut adalah fitur yang tersedia di bot ini:')
      .addFields(
        { name: '!halo', value: 'Menyapa bot', inline: true },
        { name: '!info', value: 'Melihat kartu profil kamu', inline: true },
        { name: '!gempa', value: 'Info gempa terbaru dari BMKG', inline: true },
        { name: '!hitung', value: 'Kalkulator (Contoh: `!hitung 10 + 5`)' },
        { name: '!suit', value: 'Main batu-gunting-kertas (Contoh: `!suit batu`)' }
      )
      .setTimestamp()
      .setFooter({ text: 'Dibuat dengan Node.js & Discord.js' });

    message.reply({ embeds: [helpEmbed] });
    }
}