const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { temaWarna, formatItem, formatProfesi, kartuBelumDaftar } = require('../utils/emoji');


async function handleKarakter(interaction, pilihan) {
  // --- DAFTAR KARAKTER ---
    // --- 1. DAFTAR KARAKTER ---
  if (pilihan === 'daftar') {
    const cekPemain = db.prepare('SELECT user_id FROM pemain WHERE user_id = ?').get(interaction.user.id);

    // Jika sudah pernah mendaftar -> Kartu Merah Marun
    if (cekPemain) {
      const sudahDaftarEmbed = new EmbedBuilder()
        .setColor(temaWarna.marun)
        .setTitle('Akun Sudah Terdaftar')
        .setDescription(
          'Kamu sudah memiliki akun petualang di **NusaNiaga**.\n\n' +
            '> Pilih **Cek Tas & Profil** pada menu utama untuk melihat status dan barangmu.'
        );

      return interaction.reply({ embeds: [sudahDaftarEmbed], ephemeral: true });
    }

    // Jika pemain baru -> Simpan ke database & tampilkan Kartu Emas Nusantara
    db.prepare('INSERT INTO pemain (user_id, nama, terakhir_regen) VALUES (?, ?, ?)')
      .run(interaction.user.id, interaction.user.username, Date.now());

    const selamatDatangEmbed = new EmbedBuilder()
      .setColor(temaWarna.emas)
      .setTitle('Pendaftaran Berhasil — NusaNiaga')
      .setDescription(
        `Selamat datang di dunia perdagangan, **${interaction.user.username}**! Karaktermu telah resmi dibuat.`
      )
      .addFields(
        { name: 'Modal Awal', value: '100 Koin', inline: true },
        { name: 'Energi Awal', value: '100 / 100', inline: true },
        {
          name: 'Langkah Selanjutnya',
          value: '> Pilih **Pilih Job** pada menu utama untuk menentukan profesi harianmu.',
          inline: false,
        }
      );

    return interaction.reply({ embeds: [selamatDatangEmbed], ephemeral: true });
  }


  // --- MENANGANI DROPDOWN PILIH PROFESI ---
    // --- 2. PILIH JOB (Memunculkan Kartu & Dropdown Profesi) ---
  if (pilihan === 'pilihjob') {
    const pemain = db.prepare('SELECT profesi, tanggal_ganti_job FROM pemain WHERE user_id = ?').get(interaction.user.id);
    if (!pemain) {
      return interaction.reply({ ...kartuBelumDaftar(), ephemeral: true });
    }

    const pilihJobEmbed = new EmbedBuilder()
      .setColor(temaWarna.emas)
      .setTitle('Pemilihan Profesi Harian')
      .setDescription(
        'Pilih satu profesi yang ingin kamu tekuni hari ini. Setiap profesi menghasilkan sumber daya berbeda yang dibutuhkan oleh profesi lainnya.\n\n' +
          '> **Catatan:** Profesi hanya dapat diubah **1 kali per hari** (reset saat pergantian hari).'
      )
      .addFields({
        name: 'Profesi Saat Ini',
        value: formatProfesi(pemain.profesi),
        inline: false,
      });

    const menuJob = new StringSelectMenuBuilder()
      .setCustomId('rpg_menu_pilih_profesi')
      .setPlaceholder('Pilih profesi harianmu...')
      .addOptions(
        new StringSelectMenuOptionBuilder().setLabel('Penambang').setEmoji('⛏️').setDescription('Menghasilkan Besi').setValue('penambang'),
        new StringSelectMenuOptionBuilder().setLabel('Penebang Kayu').setEmoji('🪓').setDescription('Menghasilkan Kayu').setValue('penebang'),
        new StringSelectMenuOptionBuilder().setLabel('Petani').setEmoji('🌾').setDescription('Menghasilkan Tali Serat').setValue('petani'),
        new StringSelectMenuOptionBuilder().setLabel('Peternak').setEmoji('🐄').setDescription('Menghasilkan Kulit').setValue('peternak'),
        new StringSelectMenuOptionBuilder().setLabel('Pemburu').setEmoji('🏹').setDescription('Menghasilkan Daging').setValue('pemburu')
      );

    return interaction.reply({
      embeds: [pilihJobEmbed],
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
      return interaction.update(kartuBelumDaftar());
    }

    if (pemain.tanggal_ganti_job === hariIni) {
      const gagalGantiEmbed = new EmbedBuilder()
        .setColor(temaWarna.marun)
        .setTitle('Pergantian Profesi Dibatasi')
        .setDescription(
          `Kamu sudah menetapkan profesi hari ini sebagai ${formatProfesi(pemain.profesi)}.\n\n` +
            '> Tunggu hingga **pergantian hari (besok)** untuk memilih profesi yang baru.'
        );

      return interaction.update({ content: null, embeds: [gagalGantiEmbed], components: [] });
    }

    db.prepare('UPDATE pemain SET profesi = ?, tanggal_ganti_job = ?, punya_alat = 0 WHERE user_id = ?')
      .run(profesiDipilih, hariIni, interaction.user.id);

    const suksesJobEmbed = new EmbedBuilder()
      .setColor(temaWarna.emas)
      .setTitle('Profesi Berhasil Ditetapkan')
      .setDescription(
        `Profesi kamu hari ini resmi ditetapkan sebagai ${formatProfesi(profesiDipilih)}.\n\n` +
          '> Pilih **Kerja** pada menu utama untuk mulai mengumpulkan bahan mentah.'
      );

    return interaction.update({ content: null, embeds: [suksesJobEmbed], components: [] });
  }

    // --- 3. CEK TAS & PROFIL ---
  if (pilihan === 'tas') {
    const pemain = hitungRegenEnergi(interaction.user.id);

    if (!pemain) {
      return interaction.reply({ ...kartuBelumDaftar(), ephemeral: true });
    }

    const daftarItem = db
      .prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ? AND jumlah > 0')
      .all(interaction.user.id);

    // Ambil data level profesi aktif dari tabel level_profesi
    const dataJob = pemain.profesi
      ? db
          .prepare('SELECT level, exp FROM level_profesi WHERE user_id = ? AND profesi = ?')
          .get(interaction.user.id, pemain.profesi)
      : null;

    const levelChar = pemain.level || 1;
    const expChar = pemain.exp || 0;
    const syaratExpChar = levelChar * 100;

    const teksProfesiLengkap = pemain.profesi
      ? `${formatProfesi(pemain.profesi)} *(Lv.${dataJob ? dataJob.level : 1} | ${dataJob ? dataJob.exp : 0}/${(dataJob ? dataJob.level : 1) * 100} EXP)*`
      : 'Belum memilih';

    const teksInventori =
      daftarItem.length > 0
        ? daftarItem.map((item) => `> ${formatItem(item.nama_item)} — **${item.jumlah} buah**`).join('\n')
        : '> *Tas masih kosong.*';

    const statusAlatTeks =
      pemain.punya_alat === 1
        ? 'Sudah Terpasang *(3–4 item)*'
        : 'Belum Terpasang *(1–2 item)*';

    const tasEmbed = new EmbedBuilder()
      .setColor(temaWarna.emas)
      .setAuthor({
        name: `Profil & Inventori — ${interaction.user.username}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setDescription(
        `**Profil**\n` +
          `> **Level Karakter:** Lv.${levelChar} *(${expChar}/${syaratExpChar} EXP)*\n` +
          `> **Profesi:** ${teksProfesiLengkap}\n` +
          `> **Saldo:** ${pemain.koin} Koin\n` +
          `> **Energi:** ${pemain.energi}/100\n` +
          `> **Alat Kerja:** ${statusAlatTeks}`
      )
      .addFields({
        name: 'Isi Tas',
        value: teksInventori,
        inline: false,
      })
      .setFooter({ text: 'Energi pulih otomatis +2 setiap menit' });

    return interaction.reply({ embeds: [tasEmbed], ephemeral: true });
  }



  // --- LEADERBOARD ---
    // --- 4. LEADERBOARD ---
  if (pilihan === 'leaderboard') {
    const topPemain = db.prepare('SELECT nama, profesi, koin FROM pemain ORDER BY koin DESC LIMIT 5').all();

    if (topPemain.length === 0) {
      const kosongEmbed = new EmbedBuilder()
        .setColor(temaWarna.marun)
        .setTitle('Peringkat Pemain Terkaya')
        .setDescription('> *Belum ada pemain yang terdaftar di NusaNiaga.*');

      return interaction.reply({ embeds: [kosongEmbed], ephemeral: true });
    }

    // Format 2 baris per pemain agar proporsional di PC maupun HP
    const teksLeaderboard = topPemain
      .map(
        (p, index) =>
          `> **#${index + 1} ${p.nama}**\n` +
          `> Profesi: ${formatProfesi(p.profesi)} | Saldo: **${p.koin} Koin**`
      )
      .join('\n\n');

    const lbEmbed = new EmbedBuilder()
      .setColor(temaWarna.emas)
      .setTitle('Peringkat Pemain Terkaya — NusaNiaga')
      .setDescription(`**Top 5 Pemain Server**\n\n${teksLeaderboard}`)
      .setFooter({ text: 'Diurutkan berdasarkan total saldo koin tertinggi' });

    return interaction.reply({ embeds: [lbEmbed], ephemeral: true });
  }

}

module.exports = { handleKarakter };
