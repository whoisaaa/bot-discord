module.exports = {
    name: '!dadu',
    description: 'Melempar dadu 1 samai 6',
    execute(message, args) {
        const angkaDadu = Math.floor(Math.random() * 6) + 1
        message.reply(`Angka Dadu yang kamu dapatkan: **${angkaDadu}**`)
    }
}