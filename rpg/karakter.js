const {
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { temaWarna, formatItem, formatProfesi, kartuBelumDaftar } = require('../utils/emoji');

function buatTampilanTas(user, pesanStatus = null) {
  const pemain = hitungRegenEnergi(user.id);
  if (!pemain) return kartuBelumDaftar();

  const daftarItem = db
    .prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ? AND jumlah > 0')
    .all(user.id);

  const daftarAlat = db
    .prepare('SELECT id, nama_alat, durability, max_durability, dipakai, kondisi FROM peralatan_pemain WHERE user_id = ?')
    .all(user.id);

  const dataJob = pemain.profesi
    ? db
        .prepare('SELECT level, exp FROM level_profesi WHERE user_id = ? AND profesi = ?')
        .get(user.id, pemain.profesi)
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

    const teksPeralatan =
    daftarAlat.length > 0
      ? daftarAlat
          .map((a) => {
            const statusKetahanan =
              a.kondisi === 'baru' ? '**Baru**' : `Ketahanan: **${a.durability}/${a.max_durability}**`;
            const statusPakai = a.dipakai === 1 ? ' **[Dipakai]**' : ' *(Disimpan)*';
            return `> ${formatItem(a.nama_alat)} — ${statusKetahanan}${statusPakai}`;
          })
          .join('\n')
      : '> *Belum memiliki peralatan.*';


  const tasEmbed = new EmbedBuilder()
    .setColor(temaWarna.emas)
    .setAuthor({
      name: `Profil & Inventori — ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setDescription(
      `**Profil**\n` +
        `> **Level Karakter:** Lv.${levelChar} *(${expChar}/${syaratExpChar} EXP)*\n` +
        `> **Profesi:** ${teksProfesiLengkap}\n` +
        `> **Saldo:** ${pemain.koin} Koin\n` +
        `> **Energi:** ${pemain.energi}/100`
    )
    .addFields(
      {
        name: 'Isi Tas (Bahan Baku)',
        value: teksInventori,
        inline: false,
      },
      {
        name: `Peralatan Dimiliki (${daftarAlat.length}/5 Slot)`,
        value: teksPeralatan,
        inline: false,
      }
    )
    .setFooter({
      text: pesanStatus || 'Energi pulih otomatis +2 setiap menit',
    });

  const barisKomponen = [];

  // Dropdown 1: Pasang / Lepas Peralatan (hanya muncul jika punya alat)
  if (daftarAlat.length > 0) {
    const menuPasangAlat = new StringSelectMenuBuilder()
      .setCustomId('rpg_tas_toggle_alat')
      .setPlaceholder('Pasang atau lepas peralatan kerja...')
      .addOptions(
        daftarAlat.map((a) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(`${a.nama_alat} (${a.kondisi === 'baru' ? 'Baru' : `${a.durability}/${a.max_durability}`})`)
            .setDescription(
              a.dipakai === 1
                ? 'Sedang dipakai — Klik untuk menyimpan ke tas'
                : 'Tersimpan — Klik untuk memakai saat bekerja'
            )
            .setValue(String(a.id))
        )
      );
    barisKomponen.push(new ActionRowBuilder().addComponents(menuPasangAlat));
  }

  // Dropdown 2: Buang Peralatan atau Bahan Baku (muncul jika punya alat ATAU bahan baku)
  const opsiBuang = [
    ...daftarAlat.map((a) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(`Alat: ${a.nama_alat} (${a.kondisi === 'baru' ? 'Baru' : `${a.durability}/${a.max_durability}`})`)
        .setDescription('Buang permanen peralatan ini dari slot')
        .setValue(`alat:${a.id}`)
    ),
    ...daftarItem.map((item) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(`Bahan: ${item.nama_item} (Stok: ${item.jumlah})`)
        .setDescription('Tentukan jumlah bahan yang ingin dibuang')
        .setValue(`bahan:${item.nama_item}`)
    ),
  ];

  if (opsiBuang.length > 0) {
    const menuHapusItem = new StringSelectMenuBuilder()
      .setCustomId('rpg_tas_hapus_item')
      .setPlaceholder('Buang peralatan atau bahan dari tas...')
      .addOptions(opsiBuang.slice(0, 25));
    barisKomponen.push(new ActionRowBuilder().addComponents(menuHapusItem));
  }

  return {
    content: null,
    embeds: [tasEmbed],
    components: barisKomponen,
  };
}

async function handleKarakter(interaction, pilihan) {
  // --- 1. DAFTAR KARAKTER ---
  if (pilihan === 'daftar') {
    const cekPemain = db.prepare('SELECT user_id FROM pemain WHERE user_id = ?').get(interaction.user.id);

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

  // --- 2. PILIH JOB ---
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
        new StringSelectMenuOptionBuilder().setLabel('Penambang').setEmoji('1588657387420778757').setDescription('Menghasilkan Besi').setValue('penambang'),
        new StringSelectMenuOptionBuilder().setLabel('Penebang Kayu').setEmoji('1588657377652248637').setDescription('Menghasilkan Kayu').setValue('penebang'),
        new StringSelectMenuOptionBuilder().setLabel('Petani').setEmoji('1588657382529966130').setDescription('Menghasilkan Tali Serat').setValue('petani'),
        new StringSelectMenuOptionBuilder().setLabel('Peternak').setEmoji('1588657385021382696').setDescription('Menghasilkan Kulit').setValue('peternak'),
        new StringSelectMenuOptionBuilder().setLabel('Pemburu').setEmoji('1588657375311564910').setDescription('Menghasilkan Daging').setValue('pemburu'),
        new StringSelectMenuOptionBuilder().setLabel('Penempa').setEmoji('1588657380114042932').setDescription('Menempa peralatan besi berketahanan tinggi untuk dijual').setValue('penempa')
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

    db.prepare('UPDATE pemain SET profesi = ?, tanggal_ganti_job = ? WHERE user_id = ?')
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
    return interaction.reply({ ...buatTampilanTas(interaction.user), ephemeral: true });
  }

  // --- DROPDOWN PASANG / LEPAS ALAT (Maksimal 1 Alat Utama Aktif) ---
  if (interaction.isStringSelectMenu() && interaction.customId === 'rpg_tas_toggle_alat') {
    const idAlat = interaction.values[0];
    const alat = db
      .prepare('SELECT id, nama_alat, dipakai FROM peralatan_pemain WHERE id = ? AND user_id = ?')
      .get(idAlat, interaction.user.id);

    if (!alat) {
      return interaction.update(buatTampilanTas(interaction.user, 'Peralatan tidak ditemukan.'));
    }

    if (alat.dipakai === 1) {
      db.prepare('UPDATE peralatan_pemain SET dipakai = 0 WHERE id = ?').run(alat.id);
      return interaction.update(buatTampilanTas(interaction.user, `${alat.nama_alat} dilepas dan disimpan ke tas.`));
    } else {
      if (alat.nama_alat !== 'Pisau Kulit Besi') {
        db.prepare("UPDATE peralatan_pemain SET dipakai = 0 WHERE user_id = ? AND nama_alat != 'Pisau Kulit Besi'")
          .run(interaction.user.id);
      }
      db.prepare('UPDATE peralatan_pemain SET dipakai = 1 WHERE id = ?').run(alat.id);
      return interaction.update(buatTampilanTas(interaction.user, `${alat.nama_alat} sekarang dipasang untuk bekerja.`));
    }
  }

  // --- DROPDOWN BUANG PERALATAN ATAU BAHAN BAKU ---
  if (interaction.isStringSelectMenu() && interaction.customId === 'rpg_tas_hapus_item') {
    const pilihanBuang = interaction.values[0];

    if (pilihanBuang.startsWith('alat:')) {
      const idAlat = pilihanBuang.split(':')[1];
      const alat = db
        .prepare('SELECT id, nama_alat FROM peralatan_pemain WHERE id = ? AND user_id = ?')
        .get(idAlat, interaction.user.id);

      if (!alat) {
        return interaction.update(buatTampilanTas(interaction.user, 'Peralatan tidak ditemukan.'));
      }

      db.prepare('DELETE FROM peralatan_pemain WHERE id = ?').run(alat.id);
      return interaction.update(buatTampilanTas(interaction.user, `${alat.nama_alat} telah dibuang dari tas.`));
    }

    if (pilihanBuang.startsWith('bahan:')) {
      const namaItem = pilihanBuang.split(':')[1];
      const stok = db
        .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
        .get(interaction.user.id, namaItem);

      if (!stok || stok.jumlah <= 0) {
        return interaction.update(buatTampilanTas(interaction.user, `Stok ${namaItem} sudah habis.`));
      }

      const modalBuang = new ModalBuilder()
        .setCustomId(`modal_rpg_buang_bahan:${namaItem}`)
        .setTitle(`Buang ${namaItem} (Stok: ${stok.jumlah})`);

      const inputJumlahBuang = new TextInputBuilder()
        .setCustomId('buang_jumlah')
        .setLabel(`Jumlah yang Dibuang (Maks. ${stok.jumlah})`)
        .setPlaceholder(`Contoh: 1 atau ${stok.jumlah}`)
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modalBuang.addComponents(new ActionRowBuilder().addComponents(inputJumlahBuang));
      return await interaction.showModal(modalBuang);
    }
  }

  // --- SUBMIT MODAL BUANG BAHAN BAKU ---
  if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_rpg_buang_bahan:')) {
    const namaItem = interaction.customId.split(':')[1];
    const jumlahBuang = parseInt(interaction.fields.getTextInputValue('buang_jumlah').trim(), 10);

    if (isNaN(jumlahBuang) || jumlahBuang <= 0) {
      return interaction.update(buatTampilanTas(interaction.user, 'Jumlah yang dibuang harus angka minimal 1.'));
    }

    const stok = db
      .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
      .get(interaction.user.id, namaItem);

    if (!stok || stok.jumlah < jumlahBuang) {
      return interaction.update(buatTampilanTas(interaction.user, `Stok ${namaItem} di tasmu tidak mencukupi.`));
    }

    db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
      .run(jumlahBuang, interaction.user.id, namaItem);

    return interaction.update(
      buatTampilanTas(interaction.user, `Berhasil membuang ${jumlahBuang}x ${namaItem} dari tas.`)
    );
  }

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
