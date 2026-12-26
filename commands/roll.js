module.exports = {
    name: '!roll',
    execute(message, args) {
            if (!args[1]) {
        return message.reply('Masukkan batas maximum angka. Contohnya: **!roll 100**')
        }
        const angkaMax = parseInt(args[1], 10);
        
        if (isNaN(angkaMax)) {
        return message.reply('Masukkan nilai maximum berupa angka. Contoh: **!roll 100**')
        }

        if (angkaMax <= 1) {
        return message.reply('Masukkan nilai maximum lebih dari 1. Contoh: **!roll 2**')
        }
        
        const JawabanBot = Math.floor(Math.random() * angkaMax) + 1
        message.reply(`Angka acak yang dihasilkan **${JawabanBot}**`)
    }
}