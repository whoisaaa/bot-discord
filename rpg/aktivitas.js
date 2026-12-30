const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { formatItem } = require('../utils/emoji');
const { daftarMisi, tambahProgresMisi } = require('../utils/misi'); // <-- Wajib di sini!

function buatTampilanDaily(userId, pesanStatus = null) {
  const pemain = db.prepare('SELECT terakhir_daily FROM pemain WHERE user_id = ?').get(userId);
  if (!pemain) {
    return {
      content: '❌ Kamu belum memiliki karakter! Pilih **📝 Daftar Karakter** terlebih dahulu.',
      embeds: [],
      components: [],
    };
  }

  const hariIni = new Date().toLocaleDateString('en-CA');
  const sudahDaily = pemain.terakhir_daily === hariIni;

  // Ambil progres misi hari ini dari tabel misi_harian
  const dataMisiUser = db
    .prepare('SELECT kode_misi, progres, diklaim FROM misi_harian WHERE user_id = ? AND tanggal = ?')
    .all(userId, hariIni);

  let adaYangBisaDiklaim = false;

  const teksMisi = daftarMisi
    .map((m) => {
      const catatan = dataMisiUser.find((d) => d.kode_misi === m.kode);
      const progres = catatan ? catatan.progres : 0;
      const diklaim = catatan ? catatan.diklaim === 1 : false;

      if (diklaim) {
        return `✅ ~~${m.nama}~~ — *Sudah diklaim*`;
      } else if (progres >= m.target) {
        adaYangBisaDiklaim = true;
        return `🟢 **${m.nama}** — **Siap Klaim (+${m.hadiah} 💰)**`;
      } else {
        return `⏳ ${m.nama} — Progres: **${progres}/${m.target}** *(Hadiah: ${m.hadiah} 💰)*`;
      }
    })
    .join('\n');

  const dailyEmbed = new EmbedBuilder()
    .setColor(0x9b59b6)
    .setTitle('📅 Bonus Harian & Papan Misi NusaNiaga')
    .addFields(
      {
        name: '🎁 Absen Harian (+50 💰)',
        value: sudahDaily ? '✅ *Sudah diklaim hari ini*' : '🟢 **Tersedia untuk diklaim!**',
        inline: false,
      },
      {
        name: '🎯 Daftar Misi Harian (Reset Tiap Pergantian Hari)',
        value: teksMisi,
        inline: false,
      }
    );

  if (pesanStatus) {
    dailyEmbed.setFooter({ text: pesanStatus });
  }

  const barisTombol = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('btn_rpg_klaim_daily')
      .setLabel('Klaim Absen (+50 💰)')
      .setEmoji('🎁')
      .setStyle(ButtonStyle.Success)
      .setDisabled(sudahDaily),
    new ButtonBuilder()
      .setCustomId('btn_rpg_klaim_semua_misi')
      .setLabel('Klaim Semua Hadiah Misi')
      .setEmoji('🎯')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(!adaYangBisaDiklaim)
  );

  return {
    content: null,
    embeds: [dailyEmbed],
    components: [barisTombol],
  };
}


function buatTampilanEnergi(userId, pesanStatus = null) {
  const pemain = hitungRegenEnergi(userId);
  if (!pemain) {
    return {
      content: '❌ Kamu belum memiliki karakter! Pilih **📝 Daftar Karakter** terlebih dahulu.',
      embeds: [],
      components: [],
    };
  }

  const stokDaging = db
    .prepare("SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = 'Daging'")
    .get(userId);
  const jumlahDaging = stokDaging ? stokDaging.jumlah : 0;

  const energiEmbed = new EmbedBuilder()
    .setColor(0x2ecc71)
    .setTitle('⚡ Pusat Pemulihan Energi')
    .setDescription(
      'Pilih cara untuk memulihkan energimu agar bisa kembali bekerja:\n\n' +
        `• **Makan Daging:** Konsumsi **1x ${formatItem('Daging')}** untuk memulihkan **+30 ⚡**\n` +
        '• **Istirahat Penginapan:** Bayar **25 💰** untuk memulihkan energi hingga **penuh (100 ⚡)**'
    )
    .addFields(
      { name: '⚡ Energi Saat Ini', value: `**${pemain.energi} / 100**`, inline: true },
      { name: '🥩 Stok Daging', value: `**${jumlahDaging} buah**`, inline: true },
      { name: '💰 Koin Kamu', value: `**${pemain.koin} Koin**`, inline: true }
    );

  if (pesanStatus) {
    energiEmbed.setFooter({ text: pesanStatus });
  }

  const barisTombol = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('btn_rpg_makan_daging')
      .setLabel('Makan 1 Daging (+30 ⚡)')
      .setEmoji('🥩')
      .setStyle(ButtonStyle.Success)
      // Otomatis mati (disabled) jika daging kosong atau energi sudah penuh 100
      .setDisabled(jumlahDaging <= 0 || pemain.energi >= 100),
    new ButtonBuilder()
      .setCustomId('btn_rpg_istirahat')
      .setLabel('Istirahat (25 💰 -> 100 ⚡)')
      .setEmoji('🛏️')
      .setStyle(ButtonStyle.Primary)
      // Otomatis mati (disabled) jika koin < 25 atau energi sudah penuh 100
      .setDisabled(pemain.koin < 25 || pemain.energi >= 100)
  );

  return {
    content: null,
    embeds: [energiEmbed],
    components: [barisTombol],
  };
}


async function handleAktivitas(interaction, pilihan) {
  // --- KERJA ---
  if (pilihan === 'kerja') {
    const { tambahProgresMisi } = require('../utils/misi');
    const dataPemain = hitungRegenEnergi(interaction.user.id);
    if (!dataPemain || !dataPemain.profesi) {
      return interaction.reply({
        content: '❌ Pilih profesi terlebih dahulu melalui menu **🎭 Pilih Job**!',
        ephemeral: true,
      });
    }

    const jedaWaktu = 30000;
    const selisih = Date.now() - dataPemain.terakhir_kerja;
    if (selisih < jedaWaktu) {
      const sisaDetik = Math.ceil((jedaWaktu - selisih) / 1000);
      return interaction.reply({
        content: `⏳ Kamu masih kelelahan! Tunggu **${sisaDetik} detik** lagi.`,
        ephemeral: true,
      });
    }

    if (dataPemain.energi < 20) {
      return interaction.reply({
        content: '⚡ Energi kamu habis (butuh minimal **20 ⚡**)!',
        ephemeral: true,
      });
    }

    const hasilProfesi = {
      penambang: 'Besi',
      penebang: 'Kayu',
      petani: 'Tali Serat',
      peternak: 'Kulit',
      pemburu: 'Daging',
    };
    const itemDidapat = hasilProfesi[dataPemain.profesi];
    const jumlahDidapat =
      dataPemain.punya_alat === 1 ? Math.floor(Math.random() * 2) + 3 : Math.floor(Math.random() * 2) + 1;

    db.prepare('UPDATE pemain SET energi = energi - 20, terakhir_kerja = ? WHERE user_id = ?')
      .run(Date.now(), interaction.user.id);

    tambahProgresMisi(interaction.user.id, 'kerja');

    db.prepare(`
      INSERT INTO inventori (user_id, nama_item, jumlah)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
    `).run(interaction.user.id, itemDidapat, jumlahDidapat);

    return interaction.reply({
      content: `⚒️ Kamu mendapatkan **${jumlahDidapat}x ${formatItem(itemDidapat)}** dari bekerja!\n⚡ Sisa energi: **${dataPemain.energi - 20} / 100**`,
      ephemeral: true,
    });
  }

  // --- CRAFT ALAT ---
  if (pilihan === 'craft') {
    const resepAlat = {
      penambang: { namaAlat: 'Beliung', bahan: [{ item: 'Kayu', jumlah: 2 }, { item: 'Daging', jumlah: 2 }] },
      penebang: { namaAlat: 'Kapak', bahan: [{ item: 'Besi', jumlah: 2 }, { item: 'Tali Serat', jumlah: 2 }] },
      petani: { namaAlat: 'Cangkul', bahan: [{ item: 'Besi', jumlah: 2 }, { item: 'Kayu', jumlah: 2 }] },
      peternak: { namaAlat: 'Ember & Kandang', bahan: [{ item: 'Kayu', jumlah: 3 }, { item: 'Tali Serat', jumlah: 2 }] },
      pemburu: { namaAlat: 'Busur & Panah', bahan: [{ item: 'Kayu', jumlah: 2 }, { item: 'Kulit', jumlah: 2 }, { item: 'Tali Serat', jumlah: 1 }] },
    };

    const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(interaction.user.id);
    if (!pemain || !pemain.profesi) {
      return interaction.reply({ content: '❌ Pilih profesi terlebih dahulu di menu **🎭 Pilih Job**!', ephemeral: true });
    }
    if (pemain.punya_alat === 1) {
      return interaction.reply({ content: '✅ Kamu sudah memiliki alat kerja untuk profesimu saat ini!', ephemeral: true });
    }

    const resep = resepAlat[pemain.profesi];

    for (const syarat of resep.bahan) {
      const cekTas = db
        .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
        .get(interaction.user.id, syarat.item);

      if (!cekTas || cekTas.jumlah < syarat.jumlah) {
        const daftarSyarat = resep.bahan.map((b) => `${b.jumlah}x ${formatItem(b.item)}`).join(', ');
        return interaction.reply({
          content: `❌ Bahan tidak cukup untuk merakit **${resep.namaAlat}**!\nSyarat bahan: ${daftarSyarat}. Beli kekurangannya di menu **🛒 Beli & Cari Barang**.`,
          ephemeral: true,
        });
      }
    }

    for (const syarat of resep.bahan) {
      db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
        .run(syarat.jumlah, interaction.user.id, syarat.item);
    }

    db.prepare('UPDATE pemain SET punya_alat = 1 WHERE user_id = ?').run(interaction.user.id);

    return interaction.reply({
      content: `🛠️ Berhasil merakit **${resep.namaAlat}**! Sekarang hasil bekerja meningkat menjadi **3–4 item**!`,
      ephemeral: true,
    });
  }

  if (pilihan === 'energi') {
    return interaction.reply({ ...buatTampilanEnergi(interaction.user.id), ephemeral: true });
  }

  // --- TOMBOL 1: MAKAN 1 DAGING (+30 ENERGI) ---
  if (interaction.isButton() && interaction.customId === 'btn_rpg_makan_daging') {
    const pemain = hitungRegenEnergi(interaction.user.id);
    const stokDaging = db
      .prepare("SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = 'Daging'")
      .get(interaction.user.id);

    if (!stokDaging || stokDaging.jumlah <= 0) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, '❌ Kamu tidak memiliki Daging di tas!'));
    }
    if (pemain.energi >= 100) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, '⚡ Energimu sudah penuh (100/100)!'));
    }

    const energiBaru = Math.min(100, pemain.energi + 30);

    db.prepare("UPDATE inventori SET jumlah = jumlah - 1 WHERE user_id = ? AND nama_item = 'Daging'").run(interaction.user.id);
    db.prepare('UPDATE pemain SET energi = ? WHERE user_id = ?').run(energiBaru, interaction.user.id);

    return interaction.update(
      buatTampilanEnergi(interaction.user.id, `✅ Nyam! Makan 1x Daging memulihkan +30 Energi (Sekarang: ${energiBaru}/100).`)
    );
  }

  // --- TOMBOL 2: ISTIRAHAT DI PENGINAPAN (25 KOIN -> 100 ENERGI) ---
  if (interaction.isButton() && interaction.customId === 'btn_rpg_istirahat') {
    const pemain = hitungRegenEnergi(interaction.user.id);

    if (pemain.koin < 25) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, '❌ Koin tidak cukup! Butuh 25 Koin untuk menginap.'));
    }
    if (pemain.energi >= 100) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, '⚡ Energimu sudah penuh (100/100)!'));
    }

    db.prepare('UPDATE pemain SET koin = koin - 25, energi = 100, terakhir_regen = ? WHERE user_id = ?')
      .run(Date.now(), interaction.user.id);

    return interaction.update(
      buatTampilanEnergi(interaction.user.id, '✅ Kamu beristirahat nyenyak! Energi pulih penuh menjadi 100/100 (-25 Koin).')
    );
  }
    // --- BUKA MENU DAILY & MISI ---
  if (pilihan === 'daily') {
    return interaction.reply({ ...buatTampilanDaily(interaction.user.id), ephemeral: true });
  }

  // --- TOMBOL KLAIM ABSEN HARIAN (+50 KOIN) ---
  if (interaction.isButton() && interaction.customId === 'btn_rpg_klaim_daily') {
    const pemain = db.prepare('SELECT terakhir_daily FROM pemain WHERE user_id = ?').get(interaction.user.id);
    const hariIni = new Date().toLocaleDateString('en-CA');

    if (pemain.terakhir_daily === hariIni) {
      return interaction.update(buatTampilanDaily(interaction.user.id, '❌ Kamu sudah mengklaim absen harian hari ini!'));
    }

    db.prepare('UPDATE pemain SET koin = koin + 50, terakhir_daily = ? WHERE user_id = ?')
      .run(hariIni, interaction.user.id);

    return interaction.update(
      buatTampilanDaily(interaction.user.id, '✅ Berhasil klaim Absen Harian! +50 Koin ditambahkan ke kantongmu.')
    );
  }

  // --- TOMBOL KLAIM MISI KERJA 3X (+100 KOIN) ---

    if (interaction.isButton() && interaction.customId === 'btn_rpg_klaim_semua_misi') {
    const hariIni = new Date().toLocaleDateString('en-CA');
    const dataMisiUser = db
      .prepare('SELECT kode_misi, progres, diklaim FROM misi_harian WHERE user_id = ? AND tanggal = ?')
      .all(interaction.user.id, hariIni);

    let totalHadiah = 0;
    let jumlahMisiDiklaim = 0;

    for (const m of daftarMisi) {
      const catatan = dataMisiUser.find((d) => d.kode_misi === m.kode);
      if (catatan && catatan.progres >= m.target && catatan.diklaim === 0) {
        totalHadiah += m.hadiah;
        jumlahMisiDiklaim += 1;
        db.prepare('UPDATE misi_harian SET diklaim = 1 WHERE user_id = ? AND kode_misi = ? AND tanggal = ?')
          .run(interaction.user.id, m.kode, hariIni);
      }
    }

    if (totalHadiah === 0) {
      return interaction.update(buatTampilanDaily(interaction.user.id, '❌ Tidak ada hadiah misi yang siap diklaim!'));
    }

    db.prepare('UPDATE pemain SET koin = koin + ? WHERE user_id = ?').run(totalHadiah, interaction.user.id);

    return interaction.update(
      buatTampilanDaily(
        interaction.user.id,
        `✅ Berhasil mengklaim ${jumlahMisiDiklaim} misi! Total +${totalHadiah} Koin masuk ke kantongmu.`
      )
    );
  }

}

module.exports = { handleAktivitas };
