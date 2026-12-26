module.exports = {
    name: '!koin',
    execute(message) {
        const angkaKoin = Math.floor(Math.random() * 2) + 1

        let status;
        if (angkaKoin === 1) status = 'GAMBAR';
        else if (angkaKoin === 2) status = 'ANGKA'

        message.reply(`Hasil lemparan koin:**${status}**`)
    }
}