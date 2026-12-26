module.exports = {
    name: '!hitung',
    execute(message, args) {
        const angka1 = parseFloat(args[1]);
        const operator = args[2];
        const angka2 = parseFloat(args[3]);

        if (isNaN(angka1) || isNaN(angka2) || !operator) {
        return message.reply('Format salah! Gunakan contoh: `!hitung 10 + 5`');
        }

        let hasil;
        if (operator === '+') hasil = angka1 + angka2;
        else if (operator === '-') hasil = angka1 - angka2;
        else if (operator === '*') hasil = angka1 * angka2;
        else if (operator === '/') {
        if (angka2 === 0) return message.reply('Tidak bisa membagi dengan angka 0!');
        hasil = angka1 / angka2;
        } else {
        return message.reply('Operator tidak dikenali! Gunakan `+`, `-`, `*`, atau `/`.');
        }

        message.reply(`Hasil dari **${angka1} ${operator} ${angka2}** adalah **${hasil}**`);
    }
}