const path = require('path');
const {
  AttachmentBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
} = require('discord.js');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');
const { formatItem, formatProfesi, kartuBelumDaftar } = require('../utils/emoji');
const { katalogItem, konfigurasiProfesi } = require('../utils/katalog');

const infoAreaProfesi = {
  penambang: {
    area: 'Area: Tambang Nusa',
    deskripsi: 'Terowongan batu alam yang kaya akan urat logam dan mineral berharga.',
    gambarSiap: 'kerja.png',
    gambarProses: 'kerja.gif',
    gambarSelesai: 'SelesaiPenambang.jpg',
  },
  penebang: {
    area: 'Area: Rimba Kayu Jati',
    deskripsi: 'Hutan lebat dengan pepohonan tinggi yang siap ditebang menjadi kayu bangunan.',
    gambarSiap: 'kerja.png',
    gambarProses: 'kerja.gif',
    gambarSelesai: 'SelesaiPenebangKayu.jpg',
  },
  petani: {
    area: 'Area: Ladang Serat Subur',
    deskripsi: 'Perkebunan tanaman rami dan serat alami untuk bahan baku tali dan kerajinan.',
    gambarSiap: 'kerja.png',
    gambarProses: 'kerja.gif',
    gambarSelesai: 'SelesaiPetani.jpg',
  },
  peternak: {
    area: 'Area: Padang Penggembalaan',
    deskripsi: 'Lembah hijau tempat merawat ternak dan mengumpulkan kulit berkualitas.',
    gambarSiap: 'kerja.png',
    gambarProses: 'kerja.gif',
    gambarSelesai: 'SelesaiPeternak.jpg',
  },
  pemburu: {
    area: 'Area: Hutan Perburuan',
    deskripsi: 'Belantara liar tempat melacak hewan buruan untuk daging segar dan kulit.',
    gambarSiap: 'kerja.png',
    gambarProses: 'kerja.gif',
    gambarSelesai: 'SelesaiPemburu.jpg',
  },
};

function buatKartuKerjaUtama(userId, opsi = {}) {
  const { mode = 'siap', pesanStatus = null, laporanKerja = null, sisaCooldown: paksaCooldown = null } = opsi;
  const pemain = hitungRegenEnergi(userId);
  if (!pemain) return kartuBelumDaftar();

  if (!pemain.profesi || pemain.profesi === 'penempa') {
    return {
      content:
        pemain.profesi === 'penempa'
          ? 'Sebagai **Penempa**, gunakan menu **Craft Alat** untuk membuka Bengkel Tempa.'
          : 'Kamu belum memilih profesi! Pilih **Pilih Job** pada menu utama terlebih dahulu.',
      flags: MessageFlags.Ephemeral,
    };
  }

  const sisaDetikDb = Math.max(0, Math.ceil((30000 - (Date.now() - (pemain.terakhir_kerja || 0))) / 1000));
  const sisaCooldown = paksaCooldown !== null ? paksaCooldown : sisaDetikDb;

  const configJob = konfigurasiProfesi[pemain.profesi];
  const infoArea = infoAreaProfesi[pemain.profesi];
  const sedangProses = mode === 'proses';
  const sedangCooldown = sisaCooldown > 0;

  const alatPemain = db
    .prepare('SELECT id, nama_alat, durability, max_durability, dipakai, kondisi FROM peralatan_pemain WHERE user_id = ?')
    .all(userId)
    .filter((a) => configJob.alatDiizinkan.includes(a.nama_alat));

  const alatAktif = alatPemain.find((a) => a.dipakai === 1);
  const estimasiHasil = alatAktif
    ? `${katalogItem[alatAktif.nama_alat].bonusHasil[0]}–${katalogItem[alatAktif.nama_alat].bonusHasil[1]} buah`
    : '1–2 buah';

  // 1. Header Atas
  const teksHeader = new TextDisplayBuilder().setContent(`## ${infoArea.area}`);

  // 2. Dropdown Pilih Alat
  const opsiAlat = [
    new StringSelectMenuOptionBuilder()
      .setLabel('Tangan Kosong (Tanpa Alat)')
      .setDescription('Hasil standar 1–2 item tanpa mengurangi ketahanan alat')
      .setValue('tanpa_alat')
      .setDefault(!alatAktif),
    ...alatPemain.map((a) => {
      const ket = a.kondisi === 'baru' ? 'Baru' : `${a.durability}/${a.max_durability}`;
      const [minH, maxH] = katalogItem[a.nama_alat].bonusHasil;
      return new StringSelectMenuOptionBuilder()
        .setLabel(`${a.nama_alat} (${ket})`)
        .setDescription(`Hasil panen ${minH}–${maxH} item`)
        .setValue(String(a.id))
        .setDefault(a.dipakai === 1);
    }),
  ];

  const barisDropdownAlat = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('rpg_kerja_pilih_alat')
      .setPlaceholder('Pilih peralatan yang akan digunakan...')
      .setDisabled(sedangProses)
      .addOptions(opsiAlat.slice(0, 25))
  );

  const pemisah = new SeparatorBuilder()
    .setDivider(true)
    .setSpacing(SeparatorSpacingSize.Small);

  // 3. Deskripsi & Pilih File Gambar Sesuai Tahap ('siap' / 'proses' / 'selesai')
  const teksDeskripsi = new TextDisplayBuilder().setContent(infoArea.deskripsi);

  let namaFileGambar = infoArea.gambarSiap;
  if (mode === 'proses') {
    namaFileGambar = infoArea.gambarProses;
  } else if (mode === 'selesai') {
    namaFileGambar = infoArea.gambarSelesai;
  }

  const jalurGambar = path.join(__dirname, '..', 'assets', namaFileGambar);
  const lampiranGambar = new AttachmentBuilder(jalurGambar, { name: namaFileGambar });
  const galeriGambar = new MediaGalleryBuilder().addItems(
    new MediaGalleryItemBuilder().setURL(`attachment://${namaFileGambar}`)
  );

  // 4. Bagian Keterangan Bawah Dinamis
  let isiKeteranganBawah = '';

  if (mode === 'proses') {
    isiKeteranganBawah =
      `**Sedang Bekerja...**\n` +
      `> *Kamu sedang turun bekerja sebagai ${formatProfesi(pemain.profesi)}... Harap tunggu 5 detik.*`;
  } else if (mode === 'selesai' && laporanKerja) {
    isiKeteranganBawah = laporanKerja;
  } else {
    isiKeteranganBawah =
      `> **Profesi:** ${formatProfesi(pemain.profesi)}  |  **Energi:** \`${pemain.energi}/100\` *(Butuh 20 Energi)*\n` +
      `> **Estimasi Panen:** ${formatItem(configJob.hasilKerja)} (**${estimasiHasil}**)`;
    if (pesanStatus) {
      isiKeteranganBawah += `\n> *${pesanStatus}*`;
    }
  }

  const teksBawah = new TextDisplayBuilder().setContent(isiKeteranganBawah);

  // 5. Tombol Aksi
  const labelTombol = sedangProses
    ? 'Sedang Bekerja (5 detik)...'
    : sedangCooldown
      ? `Istirahat (${sisaCooldown} detik)...`
      : mode === 'selesai'
        ? 'Kerja Lagi (-20 Energi)'
        : 'Mulai Bekerja (-20 Energi)';

  const barisTombol = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('btn_rpg_mulai_kerja')
      .setLabel(labelTombol)
      .setStyle(sedangProses || sedangCooldown ? ButtonStyle.Secondary : ButtonStyle.Success)
      .setDisabled(sedangProses || sedangCooldown || pemain.energi < 20)
  );

  const kartuV2 = new ContainerBuilder()
    .setAccentColor(0xd4af37)
    .addTextDisplayComponents(teksHeader)
    .addActionRowComponents(barisDropdownAlat)
    .addSeparatorComponents(pemisah)
    .addTextDisplayComponents(teksDeskripsi)
    .addMediaGalleryComponents(galeriGambar)
    .addSeparatorComponents(pemisah)
    .addTextDisplayComponents(teksBawah)
    .addActionRowComponents(barisTombol);

  return {
    components: [kartuV2],
    files: [lampiranGambar],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}

module.exports = { buatKartuKerjaUtama };
