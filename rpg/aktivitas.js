const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');

const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { temaWarna, formatItem, formatProfesi, kartuBelumDaftar } = require('../utils/emoji');
const { daftarMisi, tambahProgresMisi } = require('../utils/misi');
const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({});
const { tambahExpKarakter, tambahExpProfesi } = require('../utils/level');
const { katalogItem, konfigurasiProfesi } = require('../utils/katalog');

const sedangBekerja = new Set();

async function jalankanKerja(interaction, isTombolUlang = false) {
  // 1. Cegah pemain memulai kerja baru jika masih dalam proses bekerja
  if (sedangBekerja.has(interaction.user.id)) {
    const sibukEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Sedang Dalam Pekerjaan')
      .setDescription('Kamu sedang menyelesaikan pekerjaanmu saat ini. Tunggu beberapa detik hingga selesai!');

    return interaction.reply({ embeds: [sibukEmbed], ephemeral: true });
  }

  const dataPemain = hitungRegenEnergi(interaction.user.id);

  if (!dataPemain) {
    return isTombolUlang
      ? interaction.update(kartuBelumDaftar())
      : interaction.reply({ ...kartuBelumDaftar(), ephemeral: true });
  }

  if (!dataPemain.profesi) {
    const belumJobEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Profesi Belum Dipilih')
      .setDescription(
        'Kamu belum memiliki profesi untuk bekerja hari ini.\n\n' +
          '> Pilih **Pilih Job** pada menu utama untuk menentukan profesimu terlebih dahulu.'
      );
    return isTombolUlang
      ? interaction.update({ content: null, embeds: [belumJobEmbed], components: [] })
      : interaction.reply({ embeds: [belumJobEmbed], ephemeral: true });
  }

    if (dataPemain.profesi === 'penempa') {
    const khususTempaEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Profesi Khusus Tempa')
      .setDescription(
        'Sebagai **Penempa**, pekerjaanmu adalah menempa peralatan besi dari bahan mentah yang dibeli di pasar.\n\n' +
          '> Pilih **Craft Alat** pada menu utama untuk membuka **Bengkel Tempa**.'
      );

    return isTombolUlang
      ? interaction.update({ content: null, embeds: [khususTempaEmbed], components: [] })
      : interaction.reply({ embeds: [khususTempaEmbed], ephemeral: true });
  }


  const tombolKerjaLagi = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('btn_rpg_kerja_lagi')
      .setLabel('Kerja Lagi')
      .setEmoji('⚒️')
      .setStyle(ButtonStyle.Primary)
  );

  // 2. Cek Cooldown setelah selesai kerja (30 detik)
  const jedaWaktu = 30000;
  const selisih = Date.now() - dataPemain.terakhir_kerja;
  if (selisih < jedaWaktu) {
    const sisaDetik = Math.ceil((jedaWaktu - selisih) / 1000);
    const cooldownEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Masih Kelelahan')
      .setDescription(
        `Kamu baru saja selesai bekerja dan masih membutuhkan waktu untuk beristirahat.\n\n` +
          `> Tunggu **${sisaDetik} detik** lagi sebelum menekan tombol **Kerja Lagi**.`
      );

    return isTombolUlang
      ? interaction.update({ content: null, embeds: [cooldownEmbed], components: [tombolKerjaLagi] })
      : interaction.reply({ embeds: [cooldownEmbed], components: [tombolKerjaLagi], ephemeral: true });
  }

  // 3. Cek Kecukupan Energi
  if (dataPemain.energi < 20) {
    const habisEnergiEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Energi Tidak Mencukupi')
      .setDescription(
        `Energimu tersisa **${dataPemain.energi} / 100** (butuh minimal **20 Energi** untuk bekerja).\n\n` +
          '> Pilih **Pulihkan Energi** pada menu utama untuk makan daging atau beristirahat di penginapan.'
      );

    return isTombolUlang
      ? interaction.update({ content: null, embeds: [habisEnergiEmbed], components: [] })
      : interaction.reply({ embeds: [habisEnergiEmbed], ephemeral: true });
  }

  // 4. Kunci status pemain & tampilkan kartu "Sedang Bekerja..."
  sedangBekerja.add(interaction.user.id);

  try {
    const durasiKerjaDetik = 5; // Lama proses bekerja (5 detik)
    const sedangKerjaEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Sedang Bekerja...')
      .setDescription(
        `Kamu sedang turun ke lapangan menjalankan tugas sebagai **${dataPemain.profesi}**.\n\n` +
          `> Hasil pekerjaan akan selesai dalam **${durasiKerjaDetik} detik**...`
      );

    if (isTombolUlang) {
      await interaction.update({ content: null, embeds: [sedangKerjaEmbed], components: [] });
    } else {
      await interaction.reply({ embeds: [sedangKerjaEmbed], ephemeral: true });
    }

    // Hitung hasil kerja
    const hasilProfesi = {
      penambang: 'Besi',
      penebang: 'Kayu',
      petani: 'Tali Serat',
      peternak: 'Kulit',
      pemburu: 'Daging',
    };
        const configJob = konfigurasiProfesi[dataPemain.profesi];
    const itemDidapat = configJob.hasilKerja;

    // 1. Cek peralatan milik pemain yang cocok dengan profesi saat ini
    const semuaAlatUser = db
      .prepare('SELECT id, nama_alat, durability, max_durability FROM peralatan_pemain WHERE user_id = ? AND dipakai = 1')
      .all(interaction.user.id);

    const alatCocok = semuaAlatUser.filter((a) => configJob.alatDiizinkan.includes(a.nama_alat));

    // Pisahkan alat utama (alat hasil kerja tertinggi) dan alat ke-2 (misal Pisau Kulit Besi)
    let alatUtama = null;
    let alatKedua = null;

    for (const alat of alatCocok) {
      if (alat.nama_alat === 'Pisau Kulit Besi') {
        alatKedua = alat;
      } else if (!alatUtama || katalogItem[alat.nama_alat].tier > katalogItem[alatUtama.nama_alat].tier) {
        alatUtama = alat;
      }
    }

    // 2. Hitung jumlah item didapat berdasarkan alat utama
    let jumlahDidapat = Math.floor(Math.random() * 2) + 1; // Default tangan kosong: 1-2 item
    if (alatUtama) {
      const [minH, maxH] = katalogItem[alatUtama.nama_alat].bonusHasil;
      jumlahDidapat = Math.floor(Math.random() * (maxH - minH + 1)) + minH;
    }

    // Jika memakai alat ke-2 (Pisau Kulit Besi), dapat bonus ekstra Kulit!
    let bonusKulit = 0;
    if (alatKedua) {
      const [minK, maxK] = katalogItem[alatKedua.nama_alat].bonusHasil;
      bonusKulit = Math.floor(Math.random() * (maxK - minK + 1)) + minK;
    }

    const sisaEnergi = dataPemain.energi - 20;

    // Jalankan timer 5 detik BERSAMAAN dengan pemanggilan Gemini AI (Promise.all)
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
        // Abaikan error API dan pakai cerita cadangan
      }
      return `Kamu bekerja keras sebagai ${dataPemain.profesi} dan berhasil mengumpulkan hasil bumi dengan penuh semangat.`;
    };

    const [, ceritaKerja] = await Promise.all([tungguTimer, ambilCeritaAi()]);

        // Simpan bonus Kulit jika memakai Pisau Kulit Besi
    if (bonusKulit > 0) {
      db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, 'Kulit', ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
      `).run(interaction.user.id, bonusKulit);
    }

    // Kurangi -1 Durability alat yang terpakai & laporkan statusnya
    const laporanAlat = [];
    for (const alatDipakai of [alatUtama, alatKedua].filter(Boolean)) {
      const sisaDur = alatDipakai.durability - 1;
      if (sisaDur <= 0) {
        db.prepare('DELETE FROM peralatan_pemain WHERE id = ?').run(alatDipakai.id);
        laporanAlat.push(`**${alatDipakai.nama_alat}** *(Hancur / Rusak Total!)*`);
      } else {
        db.prepare("UPDATE peralatan_pemain SET durability = ?, kondisi = 'terpakai' WHERE id = ?").run(sisaDur, alatDipakai.id);
        laporanAlat.push(`${alatDipakai.nama_alat} *(Ketahanan: ${sisaDur}/${alatDipakai.max_durability})*`);
      }
    }

    const teksAlatTerpakai = laporanAlat.length > 0 ? laporanAlat.join(', ') : 'Tangan Kosong';
    const teksBonusKulit = bonusKulit > 0 ? ` + **${bonusKulit}x Kulit**` : '';


    // 5. Setelah 5 detik selesai, simpan perubahan ke database
    db.prepare('UPDATE pemain SET energi = ?, terakhir_kerja = ? WHERE user_id = ?')
      .run(sisaEnergi, Date.now(), interaction.user.id);

    tambahProgresMisi(interaction.user.id, 'kerja');

    db.prepare(`
      INSERT INTO inventori (user_id, nama_item, jumlah)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
    `).run(interaction.user.id, itemDidapat, jumlahDidapat);

        // 5b. Tambahkan +25 EXP Karakter & +25 EXP Profesi
    const infoChar = tambahExpKarakter(interaction.user.id, 25);
    const infoJob = tambahExpProfesi(interaction.user.id, dataPemain.profesi, 25);

        let barisStatusLevel = '';
    if (infoChar?.naikLevel) {
      barisStatusLevel += `\n> **Kenaikan Level:** Karakter naik ke **Lv.${infoChar.level}** (+${infoChar.totalBonusKoin} Koin)`;
    }
    if (infoJob?.naikLevel) {
      barisStatusLevel += `\n> **Kenaikan Profesi:** ${formatProfesi(dataPemain.profesi)} naik ke **Lv.${infoJob.level}**`;
    }

    const hasilKerjaEmbed = new EmbedBuilder()
      .setColor(temaWarna.emas)
      .setTitle('Laporan Hasil Kerja')
      .setDescription(
        `> *"${ceritaKerja}"*\n\n` +
          '**Rincian Hasil**\n' +
          `> **Diperoleh:** ${jumlahDidapat}x ${formatItem(itemDidapat)}${teksBonusKulit}\n` +
          `> **Alat Terpakai:** ${teksAlatTerpakai}\n` +
          `> **Sisa Energi:** ${sisaEnergi}/100\n` +
          `> **EXP Karakter:** Lv.${infoChar.level} *(${infoChar.exp}/${infoChar.syaratExp} EXP)*\n` +
          `> **EXP Profesi:** Lv.${infoJob.level} *(${infoJob.exp}/${infoJob.syaratExp} EXP)*${barisStatusLevel}`
      )
      .setFooter({ text: 'Cooldown kerja: 30 detik | Klik tombol di bawah untuk bekerja lagi' });


    return await interaction.editReply({
      content: null,
      embeds: [hasilKerjaEmbed],
      components: [tombolKerjaLagi],
    });
  } finally {
    // Pastikan kunci status selalu dilepas meskipun terjadi gangguan
    sedangBekerja.delete(interaction.user.id);
  }
}
// <-- Wajib di sini!

function buatTampilanDaily(userId, pesanStatus = null) {
  const pemain = db.prepare('SELECT terakhir_daily FROM pemain WHERE user_id = ?').get(userId);
  if (!pemain) return kartuBelumDaftar();

  const hariIni = new Date().toLocaleDateString('en-CA');
  const sudahDaily = pemain.terakhir_daily === hariIni;

  const dataMisiUser = db
    .prepare('SELECT kode_misi, progres, diklaim FROM misi_harian WHERE user_id = ? AND tanggal = ?')
    .all(userId, hariIni);

  let adaYangBisaDiklaim = false;

  // Kelompokkan tampilan misi per kategori agar rapi di HP maupun PC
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




function buatTampilanEnergi(userId, pesanStatus = null) {
  const pemain = hitungRegenEnergi(userId);
  if (!pemain) return kartuBelumDaftar();

  const stokDaging = db
    .prepare("SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = 'Daging'")
    .get(userId);
  const jumlahDaging = stokDaging ? stokDaging.jumlah : 0;

  const energiEmbed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle('Pusat Pemulihan Energi')
    .setDescription(
      '**Status Saat Ini**\n' +
        `> **Energi:** ${pemain.energi}/100\n` +
        `> **Stok Daging:** ${jumlahDaging} buah\n` +
        `> **Saldo:** ${pemain.koin} Koin\n\n` +
        '**Pilihan Pemulihan**\n' +
        '> **Makan Daging:**\n> Konsumsi **1 Daging** untuk memulihkan **+30 Energi**\n\n' +
        '> **Istirahat Penginapan:**\n> Bayar **25 Koin** untuk memulihkan energi hingga **penuh (100/100)**'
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

function prosesRakitAlat(userId, namaAlat) {
  const dataAlat = katalogItem[namaAlat];
  if (!dataAlat || dataAlat.tipe !== 'alat') {
    return { sukses: false, judul: 'Resep Tidak Ditemukan', deskripsi: 'Resep peralatan tidak ditemukan di katalog.' };
  }

  // 1. Jika menempa alat besi (khususPenempa), wajib punya minimal 15 Energi!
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

  // 2. Cek batas maksimal 5 slot peralatan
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

  // 3. Cek kelengkapan bahan di tas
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

  // 4. Potong bahan dari tas
  for (const syarat of dataAlat.resep) {
    db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
      .run(syarat.jumlah, userId, syarat.item);
  }

  // 5. Jika menempa alat besi: potong -15 Energi, tambah +25 EXP Profesi Penempa, & hitung progres misi!
  let teksTambahanTempa = '';
  if (dataAlat.khususPenempa) {
    db.prepare('UPDATE pemain SET energi = energi - 15 WHERE user_id = ?').run(userId);
    const infoJob = tambahExpProfesi(userId, 'penempa', 25);
    tambahProgresMisi(userId, 'kerja');
    teksTambahanTempa = `\n> **Energi Terpakai:** -15 Energi | **EXP Penempa:** Lv.${infoJob.level} *(${infoJob.exp}/${infoJob.syaratExp} EXP)*`;
  }

  // 6. Simpan peralatan baru ke tabel peralatan_pemain (dipakai = 0 / Tersimpan)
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
      '> Peralatan tersimpan di tas (**[Disimpan]**). Pasang lewat **Cek Tas & Profil** jika ingin dipakai bekerja.',
  };
}





async function handleAktivitas(interaction, pilihan) {
  // --- KERJA (Dari Menu Utama) ---
  if (pilihan === 'kerja') {
    return await jalankanKerja(interaction, false);
  }

  // --- KERJA LAGI (Dari Tombol di Kartu Hasil Kerja) ---
  if (interaction.isButton() && interaction.customId === 'btn_rpg_kerja_lagi') {
    return await jalankanKerja(interaction, true);
  }

    // --- CRAFT ALAT ---
    // --- CRAFT / TEMPA ALAT ---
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

    // JALUR KHUSUS PENEMPA: Tampilkan daftar semua alat besi yang bisa ditempa lewat dropdown
        if (pemain.profesi === 'penempa') {
      const daftarAlatBesi = Object.entries(katalogItem).filter(([, info]) => info.khususPenempa);

      // Ambil isi tas pemain saat ini untuk mengecek kecukupan bahan tiap alat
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

          return `> **${namaAlat}** *(Ketahanan ${info.maxDurability})*\n> Bahan: ${syaratStr} | ${statusBahan}`;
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

    // JALUR 5 PROFESI BIASA: Merakit alat dasar (Tier 1) milik profesinya
    const configJob = konfigurasiProfesi[pemain.profesi];
    const hasil = prosesRakitAlat(interaction.user.id, configJob.alatDasar);

    const craftEmbed = new EmbedBuilder()
      .setColor(hasil.sukses ? temaWarna.emas : temaWarna.marun)
      .setTitle(hasil.judul)
      .setDescription(hasil.deskripsi);

    return interaction.reply({ embeds: [craftEmbed], ephemeral: true });
  }

  // --- MENANGANI DROPDOWN TEMPA KHUSUS PENEMPA ---
  if (interaction.isStringSelectMenu() && interaction.customId === 'rpg_select_tempa') {
    const namaAlatDipilih = interaction.values[0];
    const hasil = prosesRakitAlat(interaction.user.id, namaAlatDipilih);

    const hasilTempaEmbed = new EmbedBuilder()
      .setColor(hasil.sukses ? temaWarna.emas : temaWarna.marun)
      .setTitle(hasil.judul)
      .setDescription(hasil.deskripsi);

    return interaction.update({ content: null, embeds: [hasilTempaEmbed], components: [] });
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
