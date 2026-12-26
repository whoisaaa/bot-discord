module.exports = {
    name: '!sapa',
    execute(message, args) {
        const namaUser = message.author.username;
        message.reply(`Halo, ${namaUser}, Semagat belajar ngodingnya!`)
    }
}