const {EmbedBuilder} = require('discord.js')

module.exports = {
    name: '!info',
    async execute(message, args) {
        const user = message.author;
        const member = message.member;

        const infoEmbed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle(`Kartu Profil: ${user.username}`)
        .setThumbnail(user.displayAvatarURL({ dynamic: true }))
        .addFields(
            { name: 'Username', value: user.tag, inline: true },
            { name: 'ID Akun', value: user.id, inline: true },
            { 
            name: 'Bergabung di Server', 
            value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`, 
            inline: false 
            }
        )
        .setTimestamp();

        message.reply({ embeds: [infoEmbed] });
    }
}