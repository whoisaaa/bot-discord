const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  name: '!setupverif',
  description: 'Memunculkan panel tombol verifikasi email',
  async execute(message, args) {
    // 1. Membuat kartu informasi (Embed)
    const panelEmbed = new EmbedBuilder()
      .setColor(0x2ECC71)
      .setTitle('Verifikasi Akun Server')
      .setDescription(
        'Untuk mendapatkan akses penuh ke server ini, silakan lakukan verifikasi menggunakan alamat email aktif Anda.\n\n' +
        '**Alur Verifikasi:**\n' +
        '1. Klik tombol **Mulai Verifikasi** di bawah.\n' +
        '2. Masukkan alamat email Anda pada formulir yang muncul.\n' +
        '3. Masukkan 6 digit kode OTP yang dikirim ke kotak masuk email Anda.'
      )
      .setFooter({ text: 'Sistem Verifikasi Otomatis' });

    // 2. Membuat tombol interaktif
    const tombolDaftar = new ButtonBuilder()
      .setCustomId('btn_buka_modal_email') // Identitas unik tombol (penting untuk Langkah 2!)
      .setLabel('Mulai Verifikasi')
      .setStyle(ButtonStyle.Success); // Warna hijau

    const tombolOtp = new ButtonBuilder()
      .setCustomId('btn_buka_modal_otp')
      .setLabel('Masukkan Kode OTP')
      .setStyle(ButtonStyle.Primary); // Biru

    // Tombol 3: Cek Status Verifikasi (CustomId baru)
    const tombolStatus = new ButtonBuilder()
      .setCustomId('btn_cek_status')
      .setLabel('Cek Status')
      .setStyle(ButtonStyle.Secondary); // Abu-abu

    // 3. Memasukkan tombol ke dalam baris (ActionRow)
    const barisTombol = new ActionRowBuilder().addComponents(
        tombolDaftar,
        tombolOtp,
        tombolStatus
    );

    // 4. Mengirim pesan Embed beserta baris tombol ke channel
    await message.channel.send({
      embeds: [panelEmbed],
      components: [barisTombol],
    });
  },
};
