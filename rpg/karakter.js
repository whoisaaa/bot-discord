const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { formatItem, formatProfesi } = require('../utils/emoji');

async function handleKarakter(interaction, pilihan) {
  // --- DAFTAR KARAKTER ---
  if (pilihan === 'daftar') {
    const cekPemain = db.prepare('SELECT user_id FROM pemain WHERE user_id = ?').get(interaction.user.id);

    if (cekPemain) {
      return interaction.reply({
        content: '❌ Kamu sudah terdaftar sebagai petualang! Pilih **🎒 Cek Tas & Profil** untuk melihat statusmu.',
        ephemeral: true,
      });
    }

    db.prepare('INSERT INTO pemain (user_id, nama, terakhir_regen) VALUES (?, ?, ?)')
      .run(interaction.user.id, interaction.user.username, Date.now());

    return interaction.reply({
      content: '✅ Selamat datang di **NusaNiaga**! Akun dibuat dengan modal **100 💰** & **100 ⚡**. Sekarang pilih **🎭 Pilih Job**!',
      ephemeral: true,
    });
  }

  // --- PILIH JOB (Memunculkan Dropdown Profesi) ---
  if (pilihan === 'pilihjob') {
    const menuJob = new StringSelectMenuBuilder()
      .setCustomId('rpg_menu_pilih_profesi')
      .setPlaceholder('🎭 Pilih profesi harianmu...')
      .addOptions(
        new StringSelectMenuOptionBuilder().setLabel('Penambang').setEmoji('⛏️').setDescription('Menghasilkan Besi').setValue('penambang'),
        new StringSelectMenuOptionBuilder().setLabel('Penebang Kayu').setEmoji('🪓').setDescription('Menghasilkan Kayu').setValue('penebang'),
        new StringSelectMenuOptionBuilder().setLabel('Petani').setEmoji('🌾').setDescription('Menghasilkan Tali Serat').setValue('petani'),
        new StringSelectMenuOptionBuilder().setLabel('Peternak').setEmoji('🐄').setDescription('Menghasilkan Kulit').setValue('peternak'),
        new StringSelectMenuOptionBuilder().setLabel('Pemburu').setEmoji('🏹').setDescription('Menghasilkan Daging').setValue('pemburu')
      );

    return interaction.reply({
      content: 'Silakan pilih profesi yang ingin kamu tekuni hari ini (berlaku sampai pergantian hari):',
      components: [new ActionRowBuilder().addComponents(menuJob)],
      ephemeral: true,
    });
  }

  // --- MENANGANI DROPDOWN PILIH PROFESI ---
  if (interaction.customId === 'rpg_menu_pilih_profesi') {
    const profesiDipilih = interaction.values[0];
    const hariIni = new Date().toLocaleDateString('en-CA');
    const pemain = db.prepare('SELECT profesi, tanggal_ganti_job FROM pemain WHERE user_id = ?').get(interaction.user.id);

    if (!pemain) {
      return interaction.update({
        content: '❌ Kamu belum mendaftar! Pilih **📝 Daftar Karakter** di menu utama terlebih dahulu.',
        components: [],
      });
    }

    if (pemain.tanggal_ganti_job === hariIni) {
      return interaction.update({
        content: `❌ Kamu sudah memilih profesi hari ini (${formatProfesi(pemain.profesi)})! Tunggu besok untuk mengganti profesi lagi.`,
        components: [],
      });
    }

    db.prepare('UPDATE pemain SET profesi = ?, tanggal_ganti_job = ?, punya_alat = 0 WHERE user_id = ?')
      .run(profesiDipilih, hariIni, interaction.user.id);

    return interaction.update({
      content: `✅ Profesi kamu hari ini resmi ditetapkan sebagai ${formatProfesi(profesiDipilih)}!`,
      components: [],
    });
  }

  // --- CEK TAS & PROFIL ---
  if (pilihan === 'tas') {
    const pemain = hitungRegenEnergi(interaction.user.id);

    if (!pemain) {
      return interaction.reply({
        content: '❌ Kamu belum memiliki karakter! Pilih **📝 Daftar Karakter** terlebih dahulu.',
        ephemeral: true,
      });
    }

    const daftarItem = db
      .prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ? AND jumlah > 0')
      .all(interaction.user.id);

    const teksInventori =
      daftarItem.length > 0
        ? daftarItem.map((item) => `• ${formatItem(item.nama_item)}: **${item.jumlah} buah**`).join('\n')
        : '*Tas masih kosong.*';

    const tasEmbed = new EmbedBuilder()
      .setColor(0x2ecc71)
      .setTitle(`🎒 Profil & Tas: ${interaction.user.username}`)
      .addFields(
        { name: '🎭 Profesi', value: formatProfesi(pemain.profesi), inline: true },
        { name: '💰 Koin', value: `${pemain.koin} Koin`, inline: true },
        { name: '⚡ Energi', value: `${pemain.energi} / 100`, inline: true },
        {
          name: '🛠️ Status Alat',
          value: `${pemain.punya_alat === 1 ? '✅ Sudah Punya Alat' : '❌ Tidak punya alat'}`,
          inline: false,
        },
        { name: '📦 Isi Tas', value: teksInventori, inline: false }
      );

    return interaction.reply({ embeds: [tasEmbed], ephemeral: true });
  }

  // --- LEADERBOARD ---
  if (pilihan === 'leaderboard') {
    const topPemain = db.prepare('SELECT nama, profesi, koin FROM pemain ORDER BY koin DESC LIMIT 5').all();

    if (topPemain.length === 0) {
      return interaction.reply({ content: 'Belum ada pemain yang terdaftar.', ephemeral: true });
    }

    const teksLeaderboard = topPemain
      .map((p, index) => `**${index + 1}. ${p.nama}** (${formatProfesi(p.profesi)}) — **${p.koin} 💰**`)
      .join('\n');

    const lbEmbed = new EmbedBuilder()
      .setColor(0xf1c40f)
      .setTitle('🏆 Top 5 Sultan NusaNiaga')
      .setDescription(teksLeaderboard);

    return interaction.reply({ embeds: [lbEmbed], ephemeral: true });
  }
}

module.exports = { handleKarakter };
