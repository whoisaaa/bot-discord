const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');
const { GoogleGenAI } = require('@google/genai');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { temaWarna, formatItem, formatProfesi, kartuBelumDaftar } = require('../utils/emoji');
const { daftarMisi, tambahProgresMisi } = require('../utils/misi');
const { tambahExpKarakter, tambahExpProfesi } = require('../utils/level');
const { katalogItem, konfigurasiProfesi } = require('../utils/katalog');
const { buatKartuKerjaUtama } = require('./kerjaV2');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const sedangBekerja = new Set();

function prosesRakitAlat(userId, namaAlat) {
  const dataAlat = katalogItem[namaAlat];
  if (!dataAlat || dataAlat.tipe !== 'alat') {
    return { sukses: false, judul: 'Resep Tidak Ditemukan', deskripsi: 'Resep peralatan tidak ditemukan di katalog.' };
  }

  if (dataAlat.khususPenempa) {
    const dataPemain = hitungRegenEnergi(userId);
    if (!dataPemain || dataPemain.energi < 15) {
      return {
        sukses: false,
        judul: 'Energi Tidak Mencukupi',
        deskripsi:
          `Menempa peralatan besi membutuhkan minimal **15 Energi** (energi saat ini: **${dataPemain ? dataPemain.energi : 0}/100**).\n\n` +
          '> Pilih **Pulihkan Energi** pada menu utama untuk makan daging atau beristirahat.',
      };
    }
  }

  const totalAlat = db.prepare('SELECT COUNT(*) AS total FROM peralatan_pemain WHERE user_id = ?').get(userId).total;
  if (totalAlat >= 5) {
    return {
      sukses: false,
      judul: 'Slot Peralatan Penuh (5/5)',
      deskripsi:
        'Kapasitas penyimpanan peralatanmu sudah penuh.\n\n' +
        '> Buka **Cek Tas & Profil** untuk membuang peralatan lama terlebih dahulu.',
    };
  }

  let bahanKurang = false;
  const rincianBahan = dataAlat.resep.map((syarat) => {
    const cekTas = db
      .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
      .get(userId, syarat.item);
    const punya = cekTas ? cekTas.jumlah : 0;

    if (punya < syarat.jumlah) {
      bahanKurang = true;
      return `> ${formatItem(syarat.item)}: **${punya}/${syarat.jumlah}** *(Kurang ${syarat.jumlah - punya})*`;
    }
    return `> ${formatItem(syarat.item)}: **${punya}/${syarat.jumlah}** *(Cukup)*`;
  });

  if (bahanKurang) {
    return {
      sukses: false,
      judul: `Bahan Belum Mencukupi — ${namaAlat}`,
      deskripsi:
        `Kamu membutuhkan bahan-bahan berikut untuk membuat **${namaAlat}**:\n\n` +
        `${rincianBahan.join('\n')}\n\n` +
        '> Beli kekurangan bahan di menu **Beli & Cari Barang**.',
    };
  }

  for (const syarat of dataAlat.resep) {
    db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
      .run(syarat.jumlah, userId, syarat.item);
  }

  let teksTambahanTempa = '';
  if (dataAlat.khususPenempa) {
    db.prepare('UPDATE pemain SET energi = energi - 15 WHERE user_id = ?').run(userId);
    const infoJob = tambahExpProfesi(userId, 'penempa', 25);
    tambahProgresMisi(userId, 'kerja');
    teksTambahanTempa = `\n> **Energi Terpakai:** -15 Energi | **EXP Penempa:** Lv.${infoJob.level} *(${infoJob.exp}/${infoJob.syaratExp} EXP)*`;
  }

  db.prepare(`
    INSERT INTO peralatan_pemain (user_id, nama_alat, durability, max_durability, dipakai, kondisi)
    VALUES (?, ?, ?, ?, 0, 'baru')
  `).run(userId, namaAlat, dataAlat.maxDurability, dataAlat.maxDurability);

  const infoLevel = tambahExpKarakter(userId, dataAlat.tier === 2 ? 60 : 40);
  const infoNaik = infoLevel?.naikLevel
    ? `\n> **Naik Level Karakter!** Sekarang **Lv.${infoLevel.level}** (+${infoLevel.totalBonusKoin} Koin)`
    : '';

  return {
    sukses: true,
    judul: 'Perakitan Peralatan Berhasil',
    deskripsi:
      `Berhasil membuat **${namaAlat}** *(Ketahanan: ${dataAlat.maxDurability}/${dataAlat.maxDurability})* (+${dataAlat.tier === 2 ? 60 : 40} EXP).${teksTambahanTempa}${infoNaik}\n\n` +
      '> Peralatan tersimpan di tas (**[Disimpan]**). Pasang lewat **Cek Tas & Profil** atau menu **Kerja** saat ingin dipakai.',
  };
}

async function jalankanKerja(interaction) {
  if (sedangBekerja.has(interaction.user.id)) {
    const sibukEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Sedang Dalam Pekerjaan')
      .setDescription('Kamu sedang menyelesaikan pekerjaanmu saat ini. Tunggu beberapa detik hingga selesai!');

    return interaction.reply({ embeds: [sibukEmbed], ephemeral: true });
  }

  const dataPemain = hitungRegenEnergi(interaction.user.id);

  if (!dataPemain) {
    return interaction.reply({ ...kartuBelumDaftar(), ephemeral: true });
  }

  if (!dataPemain.profesi) {
    const belumJobEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Profesi Belum Dipilih')
      .setDescription(
        'Kamu belum memiliki profesi untuk bekerja hari ini.\n\n' +
          '> Pilih **Pilih Job** pada menu utama untuk menentukan profesimu terlebih dahulu.'
      );
    return interaction.reply({ embeds: [belumJobEmbed], ephemeral: true });
  }

  if (dataPemain.profesi === 'penempa') {
    const khususTempaEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Profesi Khusus Tempa')
      .setDescription(
        'Sebagai **Penempa**, pekerjaanmu adalah menempa peralatan besi dari bahan mentah yang dibeli di pasar.\n\n' +
          '> Pilih **Craft Alat** pada menu utama untuk membuka **Bengkel Tempa**.'
      );
    return interaction.reply({ embeds: [khususTempaEmbed], ephemeral: true });
  }

  // Cek Cooldown (30 detik) -> Tahan tombol di kartu V2 yang sama
  const jedaWaktu = 30000;
  const selisih = Date.now() - (dataPemain.terakhir_kerja || 0);
  if (selisih < jedaWaktu) {
    const sisaDetik = Math.ceil((jedaWaktu - selisih) / 1000);
    const kartuTahan = buatKartuKerjaUtama(interaction.user.id, { sisaCooldown: sisaDetik });
    return interaction.update({
      components: kartuTahan.components,
      flags: kartuTahan.flags,
    });
  }

  // Cek Kecukupan Energi
  if (dataPemain.energi < 20) {
    const kartuKurangEnergi = buatKartuKerjaUtama(interaction.user.id, {
      pesanStatus: `Energi tidak mencukupi (${dataPemain.energi}/100). Pulihkan energi terlebih dahulu!`,
    });
    return interaction.update({
      components: kartuKurangEnergi.components,
      flags: kartuKurangEnergi.flags,
    });
  }

  sedangBekerja.add(interaction.user.id);

  try {
    const durasiKerjaDetik = 5;

    // 1. Ubah gambar ke kerja.gif & tampilkan status "Sedang Bekerja..."
    await interaction.update({
      ...buatKartuKerjaUtama(interaction.user.id, { mode: 'proses' }),
      attachments: [],
    });

    const configJob = konfigurasiProfesi[dataPemain.profesi];
    const itemDidapat = configJob.hasilKerja;

    const semuaAlatUser = db
      .prepare('SELECT id, nama_alat, durability, max_durability FROM peralatan_pemain WHERE user_id = ? AND dipakai = 1')
      .all(interaction.user.id);

    const alatCocok = semuaAlatUser.filter((a) => configJob.alatDiizinkan.includes(a.nama_alat));

    let alatUtama = null;
    let alatKedua = null;

    for (const alat of alatCocok) {
      if (alat.nama_alat === 'Pisau Kulit Besi') {
        alatKedua = alat;
      } else if (!alatUtama || katalogItem[alat.nama_alat].tier > katalogItem[alatUtama.nama_alat].tier) {
        alatUtama = alat;
      }
    }

    let jumlahDidapat = Math.floor(Math.random() * 2) + 1;
    if (alatUtama) {
      const [minH, maxH] = katalogItem[alatUtama.nama_alat].bonusHasil;
      jumlahDidapat = Math.floor(Math.random() * (maxH - minH + 1)) + minH;
    }

    let bonusKulit = 0;
    if (alatKedua) {
      const [minK, maxK] = katalogItem[alatKedua.nama_alat].bonusHasil;
      bonusKulit = Math.floor(Math.random() * (maxK - minK + 1)) + minK;
    }

    const sisaEnergi = dataPemain.energi - 20;

    const tungguTimer = new Promise((resolve) => setTimeout(resolve, durasiKerjaDetik * 1000));

    const ambilCeritaAi = async () => {
      try {
        const keteranganAlatAi = alatUtama
          ? `menggunakan ${alatUtama.nama_alat}`
          : 'bekerja dengan tangan kosong';

        const promptCerita = `Buatkan 1 kalimat pendek (maksimal 20 kata) narasi roleplay game bertema Nusantara dalam bahasa Indonesia yang santai saat seorang ${dataPemain.profesi} ${keteranganAlatAi} dan berhasil mendapatkan ${jumlahDidapat} ${itemDidapat}. Langsung tulis kalimat ceritanya tanpa tanda kutip.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: promptCerita,
        });
        if (response && response.text) return response.text.trim();
      } catch (err) {
        // Pakai cerita cadangan
      }
      return `Kamu bekerja keras sebagai ${dataPemain.profesi} dan berhasil mengumpulkan hasil bumi dengan penuh semangat.`;
    };

    const [, ceritaKerja] = await Promise.all([tungguTimer, ambilCeritaAi()]);

    if (bonusKulit > 0) {
      db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, 'Kulit', ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
      `).run(interaction.user.id, bonusKulit);
    }

    for (const alatDipakai of [alatUtama, alatKedua].filter(Boolean)) {
      const sisaDur = alatDipakai.durability - 1;
      if (sisaDur <= 0) {
        db.prepare('DELETE FROM peralatan_pemain WHERE id = ?').run(alatDipakai.id);
      } else {
        db.prepare("UPDATE peralatan_pemain SET durability = ?, kondisi = 'terpakai' WHERE id = ?")
          .run(sisaDur, alatDipakai.id);
      }
    }

    const teksBonusKulit = bonusKulit > 0 ? ` + **${bonusKulit}x Kulit**` : '';

    db.prepare('UPDATE pemain SET energi = ?, terakhir_kerja = ? WHERE user_id = ?')
      .run(sisaEnergi, Date.now(), interaction.user.id);

    tambahProgresMisi(interaction.user.id, 'kerja');

    db.prepare(`
      INSERT INTO inventori (user_id, nama_item, jumlah)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
    `).run(interaction.user.id, itemDidapat, jumlahDidapat);

    const infoChar = tambahExpKarakter(interaction.user.id, 25);
    const infoJob = tambahExpProfesi(interaction.user.id, dataPemain.profesi, 25);

    let barisStatusLevel = '';
    if (infoChar?.naikLevel) {
      barisStatusLevel += `\n> **Kenaikan Level:** Karakter naik ke **Lv.${infoChar.level}** (+${infoChar.totalBonusKoin} Koin)`;
    }
    if (infoJob?.naikLevel) {
      barisStatusLevel += `\n> **Kenaikan Profesi:** ${formatProfesi(dataPemain.profesi)} naik ke **Lv.${infoJob.level}**`;
    }

    const teksLaporan =
      `**Laporan Hasil Kerja**\n` +
      `> *"${ceritaKerja}"*\n\n` +
      `> **Diperoleh:** ${jumlahDidapat}x ${formatItem(itemDidapat)}${teksBonusKulit}\n` +
      `> **Sisa Energi:** \`${sisaEnergi}/100\`${barisStatusLevel}`;

    // 2. Ganti gambar ke Selesai<Profesi>.jpg & tahan tombol selama 30 detik
    await interaction.editReply({
      ...buatKartuKerjaUtama(interaction.user.id, {
        mode: 'selesai',
        laporanKerja: teksLaporan,
        sisaCooldown: 30,
      }),
      attachments: [],
    });

    // 3. Setelah 30 detik selesai, otomatis aktifkan kembali tombol "Kerja Lagi (-20 Energi)"
    setTimeout(() => {
      const kartuBukaTombol = buatKartuKerjaUtama(interaction.user.id, {
        mode: 'selesai',
        laporanKerja: teksLaporan,
        sisaCooldown: 0,
      });
      interaction
        .editReply({
          components: kartuBukaTombol.components,
          flags: kartuBukaTombol.flags,
        })
        .catch(() => {});
    }, 30300);
  } finally {
    sedangBekerja.delete(interaction.user.id);
  }
}

function buatTampilanEnergi(userId, pesanStatus = null) {
  const pemain = hitungRegenEnergi(userId);
  if (!pemain) return kartuBelumDaftar();

  const dagingRow = db
    .prepare("SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = 'Daging'")
    .get(userId);
  const jumlahDaging = dagingRow ? dagingRow.jumlah : 0;

  const energiEmbed = new EmbedBuilder()
    .setColor(temaWarna.emas)
    .setTitle('Pusat Pemulihan Energi')
    .setDescription(
      `**Status Energi Saat Ini:** **${pemain.energi} / 100**\n\n` +
        '**Pilihan Pemulihan**\n' +
        `> **Makan 1 Daging** — Memulihkan **+30 Energi** *(Stok di tas: ${jumlahDaging} buah)*\n` +
        `> **Istirahat di Penginapan** — Memulihkan **Energi Penuh (100/100)** *(Biaya: 25 Koin | Saldo: ${pemain.koin} Koin)*`
    );

  if (pesanStatus) {
    energiEmbed.setFooter({ text: pesanStatus });
  }

  const barisTombol = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('btn_rpg_makan_daging')
      .setLabel('Makan 1 Daging (+30 Energi)')
      .setStyle(ButtonStyle.Success)
      .setDisabled(jumlahDaging <= 0 || pemain.energi >= 100),
    new ButtonBuilder()
      .setCustomId('btn_rpg_istirahat')
      .setLabel('Istirahat (25 Koin)')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(pemain.koin < 25 || pemain.energi >= 100)
  );

  return {
    content: null,
    embeds: [energiEmbed],
    components: [barisTombol],
  };
}

function buatTampilanDaily(userId, pesanStatus = null) {
  const pemain = db.prepare('SELECT terakhir_daily FROM pemain WHERE user_id = ?').get(userId);
  if (!pemain) return kartuBelumDaftar();

  const hariIni = new Date().toLocaleDateString('en-CA');
  const sudahDaily = pemain.terakhir_daily === hariIni;

  const dataMisiUser = db
    .prepare('SELECT kode_misi, progres, diklaim FROM misi_harian WHERE user_id = ? AND tanggal = ?')
    .all(userId, hariIni);

  let adaYangBisaDiklaim = false;

  const kategoriList = ['Aktivitas', 'Dagangan Terjual', 'Pembelian'];
  const blokKategori = kategoriList
    .map((namaKat) => {
      const barisMisi = daftarMisi
        .filter((m) => m.kategori === namaKat)
        .map((m) => {
          const catatan = dataMisiUser.find((d) => d.kode_misi === m.kode);
          const progres = catatan ? catatan.progres : 0;
          const diklaim = catatan ? catatan.diklaim === 1 : false;

          if (diklaim) {
            return `> ~~${m.nama}~~ | *Selesai*`;
          } else if (progres >= m.target) {
            adaYangBisaDiklaim = true;
            return `> **${m.nama}** | **Siap Klaim**`;
          } else {
            return `> ${m.nama} | Progres: **${progres}/${m.target}**`;
          }
        })
        .join('\n');

      return `**Misi ${namaKat}**\n${barisMisi}`;
    })
    .join('\n\n');

  const statusAbsenTeks = sudahDaily
    ? '> *Sudah diklaim hari ini*'
    : '> **Tersedia untuk diklaim (+50 Koin)**';

  const dailyEmbed = new EmbedBuilder()
    .setColor(temaWarna.emas)
    .setTitle('Bonus Harian & Papan Misi')
    .setDescription(
      `**Absen Harian**\n${statusAbsenTeks}\n\n` +
        `${blokKategori}`
    )
    .setFooter({
      text: pesanStatus || 'Seluruh misi di-reset otomatis setiap pergantian hari',
    });

  const barisTombol = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('btn_rpg_klaim_daily')
      .setLabel('Klaim Absen (+50 Koin)')
      .setStyle(ButtonStyle.Success)
      .setDisabled(sudahDaily),
    new ButtonBuilder()
      .setCustomId('btn_rpg_klaim_semua_misi')
      .setLabel('Klaim Semua Hadiah Misi')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(!adaYangBisaDiklaim)
  );

  return {
    content: null,
    embeds: [dailyEmbed],
    components: [barisTombol],
  };
}

async function handleAktivitas(interaction, pilihan) {
  // 1. Tampilkan Kartu Area Kerja (Components V2)
  if (pilihan === 'kerja') {
    const dataPemain = hitungRegenEnergi(interaction.user.id);
    const sisaCooldown = dataPemain
      ? Math.max(0, Math.ceil((30000 - (Date.now() - (dataPemain.terakhir_kerja || 0))) / 1000))
      : 0;

    await interaction.reply(buatKartuKerjaUtama(interaction.user.id, { sisaCooldown }));

    // Jika dibuka di tengah masa cooldown, pasang timer otomatis untuk membuka tombol di kartu baru ini
    if (sisaCooldown > 0) {
      setTimeout(() => {
        const kartuTerbuka = buatKartuKerjaUtama(interaction.user.id, {
          mode: 'siap',
          sisaCooldown: 0,
        });
        interaction
          .editReply({
            components: kartuTerbuka.components,
            flags: kartuTerbuka.flags,
          })
          .catch(() => {});
      }, sisaCooldown * 1000 + 300);
    }
    return;
  }

  // 2. Ganti Alat langsung di Kartu Area Kerja V2
  if (interaction.isStringSelectMenu() && interaction.customId === 'rpg_kerja_pilih_alat') {
    const pilihanAlat = interaction.values[0];

    db.prepare("UPDATE peralatan_pemain SET dipakai = 0 WHERE user_id = ? AND nama_alat != 'Pisau Kulit Besi'")
      .run(interaction.user.id);

    if (pilihanAlat !== 'tanpa_alat') {
      db.prepare('UPDATE peralatan_pemain SET dipakai = 1 WHERE id = ? AND user_id = ?')
        .run(pilihanAlat, interaction.user.id);
    }

    const pesan =
      pilihanAlat === 'tanpa_alat'
        ? 'Mode diubah ke Tangan Kosong.'
        : 'Peralatan kerja berhasil dipasang.';

    const kartuAlatBaru = buatKartuKerjaUtama(interaction.user.id, { pesanStatus: pesan });
    return interaction.update({
      components: kartuAlatBaru.components,
      flags: kartuAlatBaru.flags,
    });
  }

  // 3. Mulai Bekerja / Kerja Lagi
  if (interaction.isButton() && ['btn_rpg_mulai_kerja', 'btn_rpg_kerja_lagi'].includes(interaction.customId)) {
    return await jalankanKerja(interaction);
  }

  // 4. Craft / Tempa Alat
  if (pilihan === 'craft') {
    const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(interaction.user.id);
    if (!pemain) {
      return interaction.reply({ ...kartuBelumDaftar(), ephemeral: true });
    }

    if (!pemain.profesi) {
      const belumJobEmbed = new EmbedBuilder()
        .setColor(temaWarna.marun)
        .setTitle('Profesi Belum Dipilih')
        .setDescription(
          'Kamu belum memiliki profesi untuk merakit peralatan.\n\n' +
            '> Pilih **Pilih Job** pada menu utama terlebih dahulu.'
        );
      return interaction.reply({ embeds: [belumJobEmbed], ephemeral: true });
    }

    if (pemain.profesi === 'penempa') {
      const daftarAlatBesi = Object.entries(katalogItem).filter(([, info]) => info.khususPenempa);

      const isiTasUser = db
        .prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ?')
        .all(interaction.user.id);
      const stokMap = {};
      for (const item of isiTasUser) {
        stokMap[item.nama_item] = item.jumlah;
      }

      const teksResepPenempa = daftarAlatBesi
        .map(([namaAlat, info]) => {
          const syaratStr = info.resep.map((r) => `${r.jumlah}x ${r.item}`).join(', ');
          const cukup = info.resep.every((r) => (stokMap[r.item] || 0) >= r.jumlah);
          const statusBahan = cukup ? '**Bahan Tersedia**' : '*Bahan Tidak Tersedia*';

          return `> ${formatItem(namaAlat)} *(Ketahanan ${info.maxDurability})*\n> Bahan: ${syaratStr} | ${statusBahan}`;
        })
        .join('\n\n');

      const bengkelEmbed = new EmbedBuilder()
        .setColor(temaWarna.emas)
        .setTitle('Bengkel Tempa — Khusus Penempa')
        .setDescription(
          'Pilih peralatan tingkat besi yang ingin kamu tempa untuk dipakai atau dijual di pasar:\n\n' +
            `${teksResepPenempa}`
        );

      const menuTempa = new StringSelectMenuBuilder()
        .setCustomId('rpg_select_tempa')
        .setPlaceholder('Pilih peralatan yang ingin ditempa...')
        .addOptions(
          daftarAlatBesi.map(([namaAlat, info]) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(`${namaAlat} (Ketahanan: ${info.maxDurability})`)
              .setDescription(info.resep.map((r) => `${r.jumlah}x ${r.item}`).join(', '))
              .setValue(namaAlat)
          )
        );

      return interaction.reply({
        embeds: [bengkelEmbed],
        components: [new ActionRowBuilder().addComponents(menuTempa)],
        ephemeral: true,
      });
    }

    const configJob = konfigurasiProfesi[pemain.profesi];
    const hasil = prosesRakitAlat(interaction.user.id, configJob.alatDasar);

    const craftEmbed = new EmbedBuilder()
      .setColor(hasil.sukses ? temaWarna.emas : temaWarna.marun)
      .setTitle(hasil.judul)
      .setDescription(hasil.deskripsi);

    return interaction.reply({ embeds: [craftEmbed], ephemeral: true });
  }

  // 5. Dropdown Tempa Khusus Penempa
  if (interaction.isStringSelectMenu() && interaction.customId === 'rpg_select_tempa') {
    const namaAlatDipilih = interaction.values[0];
    const hasil = prosesRakitAlat(interaction.user.id, namaAlatDipilih);

    const hasilTempaEmbed = new EmbedBuilder()
      .setColor(hasil.sukses ? temaWarna.emas : temaWarna.marun)
      .setTitle(hasil.judul)
      .setDescription(hasil.deskripsi);

    return interaction.update({ content: null, embeds: [hasilTempaEmbed], components: [] });
  }

  // 6. Pulihkan Energi
  if (pilihan === 'energi') {
    return interaction.reply({ ...buatTampilanEnergi(interaction.user.id), ephemeral: true });
  }

  if (interaction.isButton() && interaction.customId === 'btn_rpg_makan_daging') {
    const pemain = hitungRegenEnergi(interaction.user.id);
    if (!pemain) return interaction.update(kartuBelumDaftar());

    const dagingRow = db
      .prepare("SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = 'Daging'")
      .get(interaction.user.id);

    if (!dagingRow || dagingRow.jumlah <= 0) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, 'Stok Daging di tasmu kosong.'));
    }
    if (pemain.energi >= 100) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, 'Energimu sudah penuh (100/100).'));
    }

    const energiBaru = Math.min(100, pemain.energi + 30);
    db.prepare("UPDATE inventori SET jumlah = jumlah - 1 WHERE user_id = ? AND nama_item = 'Daging'").run(interaction.user.id);
    db.prepare('UPDATE pemain SET energi = ? WHERE user_id = ?').run(energiBaru, interaction.user.id);

    return interaction.update(
      buatTampilanEnergi(interaction.user.id, `Berhasil memakan 1 Daging. Energi pulih menjadi ${energiBaru}/100.`)
    );
  }

  if (interaction.isButton() && interaction.customId === 'btn_rpg_istirahat') {
    const pemain = hitungRegenEnergi(interaction.user.id);
    if (!pemain) return interaction.update(kartuBelumDaftar());

    if (pemain.koin < 25) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, 'Koin tidak cukup (butuh 25 Koin).'));
    }
    if (pemain.energi >= 100) {
      return interaction.update(buatTampilanEnergi(interaction.user.id, 'Energimu sudah penuh (100/100).'));
    }

    db.prepare('UPDATE pemain SET koin = koin - 25, energi = 100 WHERE user_id = ?').run(interaction.user.id);

    return interaction.update(
      buatTampilanEnergi(interaction.user.id, 'Berhasil beristirahat di penginapan (-25 Koin). Energi penuh 100/100.')
    );
  }

  // 7. Daily & Misi Harian
  if (pilihan === 'daily') {
    return interaction.reply({ ...buatTampilanDaily(interaction.user.id), ephemeral: true });
  }

  if (interaction.isButton() && interaction.customId === 'btn_rpg_klaim_daily') {
    const pemain = db.prepare('SELECT terakhir_daily FROM pemain WHERE user_id = ?').get(interaction.user.id);
    if (!pemain) return interaction.update(kartuBelumDaftar());

    const hariIni = new Date().toLocaleDateString('en-CA');
    if (pemain.terakhir_daily === hariIni) {
      return interaction.update(buatTampilanDaily(interaction.user.id, 'Kamu sudah mengklaim absen hari ini.'));
    }

    db.prepare('UPDATE pemain SET koin = koin + 50, terakhir_daily = ? WHERE user_id = ?')
      .run(hariIni, interaction.user.id);

    return interaction.update(
      buatTampilanDaily(interaction.user.id, 'Absen harian berhasil diklaim (+50 Koin).')
    );
  }

  if (interaction.isButton() && interaction.customId === 'btn_rpg_klaim_semua_misi') {
    const hariIni = new Date().toLocaleDateString('en-CA');
    const dataMisiUser = db
      .prepare('SELECT kode_misi, progres, diklaim FROM misi_harian WHERE user_id = ? AND tanggal = ?')
      .all(interaction.user.id, hariIni);

    let totalHadiah = 0;
    let totalExp = 0;
    let jumlahMisiDiklaim = 0;

    for (const m of daftarMisi) {
      const catatan = dataMisiUser.find((d) => d.kode_misi === m.kode);
      if (catatan && catatan.progres >= m.target && catatan.diklaim === 0) {
        totalHadiah += m.hadiah;
        totalExp += m.exp || 0;
        jumlahMisiDiklaim += 1;
        db.prepare('UPDATE misi_harian SET diklaim = 1 WHERE user_id = ? AND kode_misi = ? AND tanggal = ?')
          .run(interaction.user.id, m.kode, hariIni);
      }
    }

    if (totalHadiah === 0) {
      return interaction.update(buatTampilanDaily(interaction.user.id, 'Tidak ada hadiah misi yang siap diklaim.'));
    }

    db.prepare('UPDATE pemain SET koin = koin + ? WHERE user_id = ?').run(totalHadiah, interaction.user.id);
    const infoLevel = tambahExpKarakter(interaction.user.id, totalExp);

    const teksNaikLevel = infoLevel?.naikLevel ? ` | Naik ke Lv.${infoLevel.level}!` : '';
    return interaction.update(
      buatTampilanDaily(
        interaction.user.id,
        `Klaim ${jumlahMisiDiklaim} misi berhasil (+${totalHadiah} Koin | +${totalExp} EXP${teksNaikLevel}).`
      )
    );
  }
}

module.exports = { handleAktivitas };
