const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { temaWarna, formatItem, formatProfesi, kartuBelumDaftar } = require('../utils/emoji');
const { daftarMisi, tambahProgresMisi } = require('../utils/misi');
const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({});
const { tambahExpKarakter, tambahExpProfesi } = require('../utils/level');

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
    const itemDidapat = hasilProfesi[dataPemain.profesi];
    const jumlahDidapat =
      dataPemain.punya_alat === 1 ? Math.floor(Math.random() * 2) + 3 : Math.floor(Math.random() * 2) + 1;
    const sisaEnergi = dataPemain.energi - 20;

    // Jalankan timer 5 detik BERSAMAAN dengan pemanggilan Gemini AI (Promise.all)
    const tungguTimer = new Promise((resolve) => setTimeout(resolve, durasiKerjaDetik * 1000));

    const ambilCeritaAi = async () => {
      try {
        const promptCerita = `Buatkan 1 kalimat pendek (maksimal 20 kata) narasi roleplay game bertema Nusantara dalam bahasa Indonesia yang santai saat seorang ${dataPemain.profesi} ${dataPemain.punya_alat === 1 ? 'menggunakan alat kerjanya' : 'bekerja dengan tangan kosong'} dan berhasil mendapatkan ${jumlahDidapat} ${itemDidapat}. Langsung tulis kalimat ceritanya tanpa tanda kutip.`;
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
          `> **Diperoleh:** ${jumlahDidapat}x ${formatItem(itemDidapat)}\n` +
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
  const kategoriList = ['Kerja', 'Dagangan Terjual', 'Pembelian'];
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
  if (pilihan === 'craft') {
    const resepAlat = {
      penambang: { namaAlat: 'Beliung', bahan: [{ item: 'Kayu', jumlah: 2 }, { item: 'Daging', jumlah: 2 }] },
      penebang: { namaAlat: 'Kapak', bahan: [{ item: 'Besi', jumlah: 2 }, { item: 'Tali Serat', jumlah: 2 }] },
      petani: { namaAlat: 'Cangkul', bahan: [{ item: 'Besi', jumlah: 2 }, { item: 'Kayu', jumlah: 2 }] },
      peternak: { namaAlat: 'Ember & Kandang', bahan: [{ item: 'Kayu', jumlah: 3 }, { item: 'Tali Serat', jumlah: 2 }] },
      pemburu: { namaAlat: 'Busur & Panah', bahan: [{ item: 'Kayu', jumlah: 2 }, { item: 'Kulit', jumlah: 2 }, { item: 'Tali Serat', jumlah: 1 }] },
    };

    const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(interaction.user.id);
    if (!pemain) {
      return interaction.reply({ ...kartuBelumDaftar(), ephemeral: true });
    }

    if (!pemain.profesi) {
      const belumJobEmbed = new EmbedBuilder()
        .setColor(temaWarna.marun)
        .setTitle('Profesi Belum Dipilih')
        .setDescription(
          'Kamu belum memiliki profesi untuk membuat alat kerja.\n\n' +
            '> Pilih **Pilih Job** pada menu utama untuk menentukan profesimu terlebih dahulu.'
        );

      return interaction.reply({ embeds: [belumJobEmbed], ephemeral: true });
    }

    const resep = resepAlat[pemain.profesi];

    // 1. Jika alat sudah terpasang -> Kartu Emas
    if (pemain.punya_alat === 1) {
      const sudahPunyaEmbed = new EmbedBuilder()
        .setColor(temaWarna.emas)
        .setTitle('Alat Kerja Sudah Terpasang')
        .setDescription(
          `Kamu sudah memiliki **${resep.namaAlat}** untuk profesimu saat ini (${formatProfesi(pemain.profesi)}).\n\n` +
            '> Hasil kerjamu sudah meningkat menjadi **3–4 item** per giliran.'
        );

      return interaction.reply({ embeds: [sudahPunyaEmbed], ephemeral: true });
    }

    // 2. Cek kelengkapan bahan & tampilkan status stok tiap bahan jika ada yang kurang
    let bahanKurang = false;
    const daftarCekBahan = resep.bahan.map((syarat) => {
      const cekTas = db
        .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
        .get(interaction.user.id, syarat.item);
      const punya = cekTas ? cekTas.jumlah : 0;

      if (punya < syarat.jumlah) {
        bahanKurang = true;
        return `• ${formatItem(syarat.item)}: **${punya} / ${syarat.jumlah}** *(Kurang ${syarat.jumlah - punya})*`;
      }
      return `• ${formatItem(syarat.item)}: **${punya} / ${syarat.jumlah}** *(Cukup)*`;
    });

    if (bahanKurang) {
      const kurangBahanEmbed = new EmbedBuilder()
        .setColor(temaWarna.marun)
        .setTitle(`Bahan Belum Mencukupi — ${resep.namaAlat}`)
        .setDescription(
          `Kamu membutuhkan bahan-bahan berikut untuk merakit **${resep.namaAlat}**:\n\n` +
            `${daftarCekBahan.join('\n')}\n\n` +
            '> Beli kekurangan bahan di menu **Beli & Cari Barang**.'
        );

      return interaction.reply({ embeds: [kurangBahanEmbed], ephemeral: true });
    }

    // 3. Potong bahan & aktifkan status alat
    for (const syarat of resep.bahan) {
      db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
        .run(syarat.jumlah, interaction.user.id, syarat.item);
    }

    db.prepare('UPDATE pemain SET punya_alat = 1 WHERE user_id = ?').run(interaction.user.id);

    const suksesCraftEmbed = new EmbedBuilder()
      .setColor(temaWarna.emas)
      .setTitle('Perakitan Alat Berhasil')
      .setDescription(
        `Selamat! Kamu telah berhasil merakit **${resep.namaAlat}** untuk profesi ${formatProfesi(pemain.profesi)}.\n\n` +
          '> Hasil panen **Kerja** kini meningkat permanen menjadi **3–4 item** (selama profesi tidak diganti).'
      );

    return interaction.reply({ embeds: [suksesCraftEmbed], ephemeral: true });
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
