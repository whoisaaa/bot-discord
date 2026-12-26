module.exports = {
    name: '!tanya',
    execute(message, args) {
        const pertanyaanUser = args[1]?.toLowerCase();
        const jawabanBot = ['Ya, pasti!', 'Tidak mungkin', 'Coba tanya lagi nanti', 'Sangat meragukan'];

        if (!args[1]) {
        return message.reply('Masukkan pertanyaan anda, Contoh "!tanya apakah besok hujan?"');
        }

        const pertanyaanBalasan = args.slice(1).join(' ')
        const balasanBot = jawabanBot[Math.floor(Math.random() * jawabanBot.length)];

        message.reply(`Pertanyaan: ${pertanyaanBalasan}\nJawaban Bot: ${balasanBot}`)
    }
}