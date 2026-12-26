const {EmbedBuilder} = require('discord.js')

module.exports = {
    name: '!gempa',
    async execute(message){
        try {
        const response = await fetch('https://www.bmkg.go.id/publik/gempa', {
            headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) DiscordBot/1.0'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const gempa = data.Infogempa.gempa;

        const gempaEmbed = new EmbedBuilder()
            .setColor(0xE74C3C)
            .setTitle('Info Gempa Bumi Terbaru (BMKG)')
            .setDescription(`**Wilayah:** ${gempa.Wilayah}`)
            .addFields(
            { name: 'Waktu', value: `${gempa.Tanggal} | ${gempa.Jam}`, inline: false },
            { name: 'Magnitudo', value: `${gempa.Magnitude} SR`, inline: true },
            { name: 'Kedalaman', value: gempa.Kedalaman, inline: true },
            { name: 'Koordinat', value: `${gempa.Lintang}, ${gempa.Bujur}`, inline: true },
            { name: 'Potensi', value: gempa.Potensi, inline: false }
            )
            .setImage('https://bmkg.go.id' + gempa.Shakemap)
            .setFooter({ text: 'Sumber: Data Terbuka BMKG' });

        await message.reply({ embeds: [gempaEmbed] });
        } catch (error) {
        console.error('Detail error BMKG:', error);
        message.reply('Maaf, gagal mengambil data gempa dari server BMKG saat ini.');
        }
    }
}