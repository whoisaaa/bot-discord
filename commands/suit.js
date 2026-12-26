module.exports = {
    name: '!suit',
    execute(message,args) {
        const pilihanUser = args[1]?.toLowerCase();
        const opsi = ['batu', 'gunting', 'kertas'];

        if (!opsi.includes(pilihanUser)) {
        return message.reply('Pilih salah satu: `!suit batu`, `!suit gunting`, atau `!suit kertas`');
        }

        const pilihanBot = opsi[Math.floor(Math.random() * opsi.length)];
        let status;
        if (pilihanUser === pilihanBot) status = 'Hasilnya **SERI**!';
        else if (
        (pilihanUser === 'batu' && pilihanBot === 'gunting') ||
        (pilihanUser === 'gunting' && pilihanBot === 'kertas') ||
        (pilihanUser === 'kertas' && pilihanBot === 'batu')
        ) {
        status = 'Selamat, **KAMU MENANG**!';
        } else {
        status = 'Yah, **KAMU KALAH**!';
        }

        message.reply(`Kamu pilih **${pilihanUser}**, Bot pilih **${pilihanBot}**. ${status}`);
    }
}