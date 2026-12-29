const { 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle 
} = require('discord.js');
const { handleRpgInteraction } = require('./rpgHandler');
const nodemailer = require('nodemailer');
const db = require('../database'); // Pakai '../' karena masuk ke dalam folder events/

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
        // Arahkan semua Select Menu, Button, atau Modal milik RPG ke rpgHandler.js
    if (
      interaction.isStringSelectMenu() ||
      (interaction.customId && interaction.customId.includes('rpg_'))
    ) {
      return await handleRpgInteraction(interaction);
    }


    if (interaction.isButton()) {
        // 1. Tombol dari panel !setupverif -> Buka pop-up Email
        

        if (interaction.customId === 'btn_buka_modal_email') {
        const modalEmail = new ModalBuilder()
            .setCustomId('modal_submit_email')
            .setTitle('Formulir Verifikasi Email');
        

        const inputEmail = new TextInputBuilder()
            .setCustomId('input_alamat_email')
            .setLabel('Masukkan Alamat Email Aktif Anda')
            .setPlaceholder('contoh: mahasiswa@gmail.com')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        modalEmail.addComponents(new ActionRowBuilder().addComponents(inputEmail));
        await interaction.showModal(modalEmail);
        }

        // 2. Tombol rahasia setelah email terkirim -> Buka pop-up Kode OTP
        else if (interaction.customId === 'btn_buka_modal_otp') {
        const modalOtp = new ModalBuilder()
            .setCustomId('modal_submit_otp')
            .setTitle('Masukkan Kode OTP');

        const inputKode = new TextInputBuilder()
            .setCustomId('input_kode_otp')
            .setLabel('Masukkan 6 Digit Kode dari Email Anda')
            .setPlaceholder('Contoh: 849201')
            .setStyle(TextInputStyle.Short)
            .setMinLength(6)
            .setMaxLength(6)
            .setRequired(true);

        modalOtp.addComponents(new ActionRowBuilder().addComponents(inputKode));
        await interaction.showModal(modalOtp);
        }

        // 3. Tombol Cek Status dari panel !setupverif
        else if (interaction.customId === 'btn_cek_status') {
        const dataUser = db.prepare('SELECT email, status FROM verifikasi WHERE user_id = ?').get(interaction.user.id);

        if (!dataUser) {
            return interaction.reply({
            content: 'Kamu belum pernah melakukan pendaftaran. Klik tombol **Mulai Verifikasi** untuk mulai.',
            ephemeral: true,
            });
        }

        if (dataUser.status === 'PENDING') {
            return interaction.reply({
            content: `Status kamu masih **PENDING** untuk email **${dataUser.email}**. Silakan klik tombol **Masukkan Kode OTP**.`,
            ephemeral: true,
            });
        }

        return interaction.reply({
            content: `Akun kamu sudah **TERVERIFIKASI** dengan email **${dataUser.email}**.`,
            ephemeral: true,
        });
        }

    }

    // ==========================================
    // B. MENANGANI PENGIRIMAN POP-UP (isModalSubmit)
    // ==========================================
    else if (interaction.isModalSubmit()) {
        // 1. Saat pengguna menekan Submit pada pop-up Email
        if (interaction.customId === 'modal_submit_email') {
        // Tunda balasan secara rahasia (ephemeral) karena kirim email butuh waktu beberapa detik
        await interaction.deferReply({ ephemeral: true });

        const emailTujuan = interaction.fields.getTextInputValue('input_alamat_email').trim();

        if (!emailTujuan.includes('@') || !emailTujuan.includes('.')) {
            return interaction.editReply('Format email tidak valid! Silakan klik tombol verifikasi lagi.');
        }

        const cekUser = db.prepare('SELECT status FROM verifikasi WHERE user_id = ?').get(interaction.user.id);
        if (cekUser && cekUser.status === 'VERIFIED') {
            return interaction.editReply('Akun Discord Anda sudah terverifikasi sebelumnya!');
        }

        const kodeOtp = Math.floor(100000 + Math.random() * 900000).toString();
        const waktuKadaluarsa = Date.now() + 5 * 60 * 1000;

        try {
            await transporter.sendMail({
            from: `"Bot Verifikasi" <${process.env.EMAIL_USER}>`,
            to: emailTujuan,
            subject: 'Kode Verifikasi Akun Discord Anda',
            text: `Halo ${interaction.user.username},\n\nKode OTP verifikasi Anda adalah: ${kodeOtp}\nKode ini berlaku selama 5 menit.`,
            });

            db.prepare(`
            INSERT OR REPLACE INTO verifikasi (user_id, email, kode_otp, expired_at, status)
            VALUES (?, ?, ?, ?, 'PENDING')
            `).run(interaction.user.id, emailTujuan, kodeOtp, waktuKadaluarsa);

            // Siapkan tombol kedua untuk membuka pop-up kode OTP
            const tombolOtp = new ButtonBuilder()
            .setCustomId('btn_buka_modal_otp')
            .setLabel('Masukkan Kode OTP')
            .setStyle(ButtonStyle.Primary);

            await interaction.editReply({
            content: `Kode OTP telah dikirim ke **${emailTujuan}**! Cek kotak masuk/spam Anda, lalu klik tombol di bawah dalam waktu 5 menit:`,
            components: [new ActionRowBuilder().addComponents(tombolOtp)],
            });
        } catch (error) {
            console.error('Gagal kirim OTP:', error);
            await interaction.editReply('Maaf, gagal mengirim email verifikasi. Pastikan alamat email aktif.');
        }
        }

        // 2. Saat pengguna menekan Submit pada pop-up Kode OTP
        else if (interaction.customId === 'modal_submit_otp') {
        const kodeInput = interaction.fields.getTextInputValue('input_kode_otp').trim();
        const dataUser = db.prepare('SELECT * FROM verifikasi WHERE user_id = ?').get(interaction.user.id);

        if (!dataUser) {
            return interaction.reply({ content: 'Data pendaftaran tidak ditemukan. Silakan mulai ulang.', ephemeral: true });
        }
        if (dataUser.status === 'VERIFIED') {
            return interaction.reply({ content: 'Akun Anda sudah terverifikasi sebelumnya!', ephemeral: true });
        }
        if (Date.now() > dataUser.expired_at) {
            return interaction.reply({ content: 'Kode OTP sudah kedaluwarsa (lewat 5 menit)! Silakan klik tombol Mulai Verifikasi lagi.', ephemeral: true });
        }
        if (kodeInput !== dataUser.kode_otp) {
            return interaction.reply({ content: 'Kode OTP salah! Silakan cek kembali email Anda dan klik tombol Masukkan Kode OTP lagi.', ephemeral: true });
        }

        // Update status di database
        db.prepare("UPDATE verifikasi SET status = 'VERIFIED' WHERE user_id = ?").run(interaction.user.id);

            try {
            const member = await interaction.guild.members.fetch(interaction.user.id);
            const role = await interaction.guild.roles.fetch(process.env.VERIFIED_ROLE_ID);

            if (role) {
                await member.roles.add(role);
                console.log(`Berhasil memberikan role ${role.name} kepada ${interaction.user.tag}`);
            }
            } catch (error) {
            console.error('Gagal memberikan role:', error);
            }


        await interaction.reply({
            content: 'Selamat! Akun Discord dan email Anda telah **berhasil diverifikasi**!',
            ephemeral: true,
        });
        }
    }
    }
  };

