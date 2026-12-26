const nodemailer = require('nodemailer');
const db = require('../database');

// 1. Siapkan kurir pengirim email menggunakan kredensial di .env
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

module.exports = {
  name: '!daftar',
  description: 'Mendaftarkan email dan mengirim kode OTP verifikasi',
  async execute(message, args) {
    const emailTujuan = args[1];

    // 2. Validasi input email sederhana
    if (!emailTujuan || !emailTujuan.includes('@') || !emailTujuan.includes('.')) {
      return message.reply('Masukkan alamat email yang valid! Contoh: `!daftar nama@gmail.com`');
    }

    // 3. Cek apakah user ini sudah terverifikasi sebelumnya
    const cekUser = db.prepare('SELECT status FROM verifikasi WHERE user_id = ?').get(message.author.id);
    if (cekUser && cekUser.status === 'VERIFIED') {
      return message.reply('Akun Discord kamu sudah terverifikasi sebelumnya!');
    }

    // 4. Buat 6 digit kode OTP acak dan batas waktu 5 menit (300.000 milidetik)
    const kodeOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const waktuKadaluarsa = Date.now() + 5 * 60 * 1000;

    try {
      // 5. Kirim email terlebih dahulu
      await transporter.sendMail({
        from: `"Bot Verifikasi" <${process.env.EMAIL_USER}>`,
        to: emailTujuan,
        subject: 'Kode Verifikasi Akun Discord Anda',
        text: `Halo ${message.author.username},\n\nKode OTP verifikasi Anda adalah: ${kodeOtp}\nKode ini berlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.`,
      });

      // 6. Jika email berhasil terkirim, simpan atau perbarui data di database
      const simpan = db.prepare(`
        INSERT OR REPLACE INTO verifikasi (user_id, email, kode_otp, expired_at, status)
        VALUES (?, ?, ?, ?, 'PENDING')
      `);
      simpan.run(message.author.id, emailTujuan, kodeOtp, waktuKadaluarsa);

      message.reply(`Kode OTP 6 digit telah dikirim ke **${emailTujuan}**! Cek kotak masuk (atau folder Spam), lalu ketik \`!verifikasi <kode>\` dalam waktu 5 menit.`);
    } catch (error) {
      console.error('Gagal mengirim email OTP:', error);
      message.reply('Maaf, gagal mengirim email verifikasi. Pastikan alamat email benar atau cek konfigurasi server.');
    }
  },
};
