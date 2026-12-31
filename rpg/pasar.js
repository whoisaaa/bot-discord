const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const db = require('../database');
const { temaWarna, formatItem, kartuBelumDaftar } = require('../utils/emoji');
const { tambahProgresMisi } = require('../utils/misi');
const { tambahExpKarakter } = require('../utils/level');

// Halaman 1: Tampilan Awal Pemilihan Kategori Pasar
function buatTampilanKategoriPasar() {
  const semuaDagangan = db.prepare('SELECT nama_item, max_durability FROM pasar').all();

  const petaJumlah = {};
  let totalSemua = 0;

  for (const row of semuaDagangan) {
    totalSemua += 1;
    if (row.max_durability !== null) {
      petaJumlah['Peralatan'] = (petaJumlah['Peralatan'] || 0) + 1;
    } else {
      petaJumlah[row.nama_item] = (petaJumlah[row.nama_item] || 0) + 1;
    }
  }

  const daftarKategori = ['Besi', 'Kayu', 'Tali Serat', 'Kulit', 'Daging', 'Peralatan'];
  const teksKategori = daftarKategori
    .map((nama) => `> **${formatItem(nama)}** — ${petaJumlah[nama] || 0} paket tersedia`)
    .join('\n');

  const kategoriEmbed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle('Papan Pasar NusaNiaga')
    .setDescription(
      'Selamat datang di pusat perdagangan antar-pemain. Barang diurutkan otomatis dari **harga paling murah**.\n\n' +
        `**Kategori Tersedia** *(Total: ${totalSemua} paket)*\n` +
        `${teksKategori}\n\n` +
        '*Pilih salah satu kategori pada menu di bawah untuk mulai menelusuri barang.*'
    );

  const menuKategori = new StringSelectMenuBuilder()
    .setCustomId('rpg_pasar_kategori')
    .setPlaceholder('Pilih kategori barang...')
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(`Semua Barang (${totalSemua} paket)`)
        .setDescription('Tampilkan seluruh dagangan termurah')
        .setValue('semua'),
      ...daftarKategori.map((nama) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(`${nama} (${petaJumlah[nama] || 0} paket)`)
          .setDescription(`Lihat daftar penjualan ${nama}`)
          .setValue(nama)
      )
    );

  return {
    content: null,
    embeds: [kategoriEmbed],
    components: [new ActionRowBuilder().addComponents(menuKategori)],
  };
}

// Halaman 2: Daftar Dagangan (Maksimal 10 Item/Halaman, Diurutkan Harga Termurah)
function buatTampilanPasar(filterItem = 'semua', halaman = 1, pesanStatus = null) {
  const limit = 10;

  let totalRow;
  if (filterItem === 'semua') {
    totalRow = db.prepare('SELECT COUNT(*) AS total FROM pasar').get();
  } else if (filterItem === 'Peralatan') {
    totalRow = db.prepare('SELECT COUNT(*) AS total FROM pasar WHERE max_durability IS NOT NULL').get();
  } else {
    totalRow = db.prepare('SELECT COUNT(*) AS total FROM pasar WHERE nama_item = ? AND max_durability IS NULL').get(filterItem);
  }

  const totalItem = totalRow.total;
  const totalHalaman = Math.max(1, Math.ceil(totalItem / limit));
  const halamanAman = Math.min(Math.max(1, halaman), totalHalaman);
  const offset = (halamanAman - 1) * limit;

  let daftarDagangan;
  if (filterItem === 'semua') {
    daftarDagangan = db
      .prepare('SELECT id, penjual_id, nama_item, jumlah, harga, max_durability FROM pasar ORDER BY harga ASC LIMIT ? OFFSET ?')
      .all(limit, offset);
  } else if (filterItem === 'Peralatan') {
    daftarDagangan = db
      .prepare('SELECT id, penjual_id, nama_item, jumlah, harga, max_durability FROM pasar WHERE max_durability IS NOT NULL ORDER BY harga ASC LIMIT ? OFFSET ?')
      .all(limit, offset);
  } else {
    daftarDagangan = db
      .prepare('SELECT id, penjual_id, nama_item, jumlah, harga, max_durability FROM pasar WHERE nama_item = ? AND max_durability IS NULL ORDER BY harga ASC LIMIT ? OFFSET ?')
      .all(filterItem, limit, offset);
  }

  const daftarKategori = ['Besi', 'Kayu', 'Tali Serat', 'Kulit', 'Daging', 'Peralatan'];
  const menuGantiKategori = new StringSelectMenuBuilder()
    .setCustomId('rpg_pasar_kategori')
    .setPlaceholder(`Kategori: ${filterItem === 'semua' ? 'Semua Barang' : filterItem}`)
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel('Semua Barang')
        .setDescription('Tampilkan seluruh dagangan termurah')
        .setValue('semua'),
      ...daftarKategori.map((nama) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(nama)
          .setDescription(`Lihat daftar penjualan ${nama}`)
          .setValue(nama)
      )
    );

  const barisGantiKategori = new ActionRowBuilder().addComponents(menuGantiKategori);

  if (daftarDagangan.length === 0) {
    const kosongEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle(filterItem === 'semua' ? 'Papan Pasar NusaNiaga' : `Pasar — Kategori ${formatItem(filterItem)}`)
      .setDescription('> *Tidak ada dagangan tersedia pada kategori ini.*');

    if (pesanStatus) kosongEmbed.setFooter({ text: pesanStatus });

    return {
      content: null,
      embeds: [kosongEmbed],
      components: [barisGantiKategori],
    };
  }

  const teksPasar = daftarDagangan
    .map((item, idx) => {
      const tagBaru = item.max_durability !== null ? ' *(Baru)*' : '';
      return `> ${offset + idx + 1}. ${formatItem(item.nama_item)}${tagBaru} (**${item.jumlah}x**) — **${item.harga} Koin**`;
    })
    .join('\n');

  const pasarEmbed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle(filterItem === 'semua' ? 'Papan Pasar — Semua Barang' : `Papan Pasar — ${formatItem(filterItem)}`)
    .setDescription(
      `**Daftar Harga Termurah** *(Halaman ${halamanAman} dari ${totalHalaman})*\n${teksPasar}\n\n` +
        '*Pilih paket barang pada menu pertama untuk membeli, atau ganti kategori pada menu kedua.*'
    );

  if (pesanStatus) {
    pasarEmbed.setFooter({ text: pesanStatus });
  }

  const menuBeli = new StringSelectMenuBuilder()
    .setCustomId(`rpg_select_beli:${filterItem}:${halamanAman}`)
    .setPlaceholder('Pilih barang yang ingin dibeli...')
    .addOptions(
      daftarDagangan.map((item) => {
        const tagBaru = item.max_durability !== null ? ' [Baru]' : '';
        return new StringSelectMenuOptionBuilder()
          .setLabel(`${item.nama_item}${tagBaru} (${item.jumlah}x) — ${item.harga} Koin`)
          .setDescription('Klik untuk membeli paket barang ini')
          .setValue(String(item.id));
      })
    );

  const barisNavigasi = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`btn_rpg_pasar_page:${filterItem}:${halamanAman - 1}`)
      .setLabel('Sebelumnya')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(halamanAman <= 1),
    new ButtonBuilder()
      .setCustomId(`btn_rpg_pasar_page:${filterItem}:${halamanAman + 1}`)
      .setLabel('Berikutnya')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(halamanAman >= totalHalaman)
  );

  return {
    content: null,
    embeds: [pasarEmbed],
    components: [
      new ActionRowBuilder().addComponents(menuBeli),
      barisGantiKategori,
      barisNavigasi,
    ],
  };
}

// Halaman Etalase Jual & Tarik Dagangan
function buatTampilanJual(userId, pesanStatus = null) {
  const alatBaruSaya = db
    .prepare("SELECT id, nama_alat, durability, max_durability, kondisi FROM peralatan_pemain WHERE user_id = ? AND kondisi = 'baru'")
    .all(userId);

  const daftarItem = db
    .prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ? AND jumlah > 0')
    .all(userId);

  const daganganSaya = db
    .prepare('SELECT id, nama_item, jumlah, harga, max_durability FROM pasar WHERE penjual_id = ?')
    .all(userId);

  if (daftarItem.length === 0 && alatBaruSaya.length === 0 && daganganSaya.length === 0) {
    const kosongEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle('Etalase Penjualan & Dagangan Aktif')
      .setDescription('> *Tas kamu kosong dan kamu tidak memiliki dagangan aktif di pasar.*');

    if (pesanStatus) kosongEmbed.setFooter({ text: pesanStatus });
    return { content: null, embeds: [kosongEmbed], components: [] };
  }

  const barisBahan = daftarItem.map((item) => `> ${formatItem(item.nama_item)} — **${item.jumlah} buah**`);
  const barisAlat = alatBaruSaya.map((a) => `> **${a.nama_alat}** — **Baru** *(Ketahanan ${a.max_durability})*`);
  const gabunganTas = [...barisBahan, ...barisAlat];
  const teksTas = gabunganTas.length > 0 ? gabunganTas.join('\n') : '> *Tas siap jual kosong*';

  const teksDagangan =
    daganganSaya.length > 0
      ? daganganSaya
          .map((d, idx) => {
            const tagBaru = d.max_durability !== null ? ' *(Baru)*' : '';
            return `> ${idx + 1}. ${formatItem(d.nama_item)}${tagBaru} (**${d.jumlah}x**) — **${d.harga} Koin**`;
          })
          .join('\n')
      : '> *Tidak ada barang yang sedang dijual*';

  const jualEmbed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle('Etalase Penjualan & Dagangan Aktif')
    .setDescription(
      `**Isi Tas Siap Jual**\n${teksTas}\n\n` +
        `**Dagangan Aktif di Pasar**\n${teksDagangan}`
    );

  if (pesanStatus) {
    jualEmbed.setFooter({ text: pesanStatus });
  }

  const barisKomponen = [];

  const opsiJual = [
    ...daftarItem.map((item) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(`${item.nama_item} (Stok: ${item.jumlah})`)
        .setDescription('Atur jumlah & harga jual bahan baku')
        .setValue(`bahan:${item.nama_item}`)
    ),
    ...alatBaruSaya.map((a) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(`${a.nama_alat} — Baru (Ketahanan: ${a.max_durability})`)
        .setDescription('Atur harga jual peralatan ini')
        .setValue(`alat:${a.id}`)
    ),
  ];

  if (opsiJual.length > 0) {
    const menuJual = new StringSelectMenuBuilder()
      .setCustomId('rpg_select_jual')
      .setPlaceholder('Pilih barang atau peralatan untuk dijual...')
      .addOptions(opsiJual.slice(0, 25));
    barisKomponen.push(new ActionRowBuilder().addComponents(menuJual));
  }

  if (daganganSaya.length > 0) {
    const menuTarik = new StringSelectMenuBuilder()
      .setCustomId('rpg_select_tarik')
      .setPlaceholder('Pilih dagangan untuk ditarik kembali...')
      .addOptions(
        daganganSaya.slice(0, 25).map((d) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(`${d.nama_item}${d.max_durability !== null ? ' (Baru)' : ''} (${d.jumlah}x) — ${d.harga} Koin`)
            .setDescription('Batalkan penjualan & kembalikan ke tas')
            .setValue(String(d.id))
        )
      );
    barisKomponen.push(new ActionRowBuilder().addComponents(menuTarik));
  }

  return {
    content: null,
    embeds: [jualEmbed],
    components: barisKomponen,
  };
}

async function handlePasar(interaction, pilihan) {
  const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(interaction.user.id);
  if (!pemain) {
    return interaction.reply({ ...kartuBelumDaftar(), ephemeral: true });
  }

  if (pilihan === 'jual') {
    return interaction.reply({ ...buatTampilanJual(interaction.user.id), ephemeral: true });
  } else if (pilihan === 'beli') {
    return interaction.reply({ ...buatTampilanKategoriPasar(), ephemeral: true });
  }

  // Tombol Navigasi Halaman
  if (interaction.isButton() && interaction.customId.startsWith('btn_rpg_pasar_page:')) {
    const [, filterItem, halamanStr] = interaction.customId.split(':');
    return interaction.update(buatTampilanPasar(filterItem, parseInt(halamanStr, 10)));
  }

  // Menangani semua Dropdown di Pasar
  if (interaction.isStringSelectMenu()) {
    if (interaction.customId === 'rpg_pasar_kategori') {
      const kategoriDipilih = interaction.values[0];
      return interaction.update(buatTampilanPasar(kategoriDipilih, 1));
    } else if (interaction.customId === 'rpg_select_jual') {
      const pilihanJual = interaction.values[0];

      // 1. Jika yang dipilih adalah Peralatan Baru ('alat:ID')
      if (pilihanJual.startsWith('alat:')) {
        const idAlat = pilihanJual.split(':')[1];
        const alat = db
          .prepare("SELECT id, nama_alat, max_durability FROM peralatan_pemain WHERE id = ? AND user_id = ? AND kondisi = 'baru'")
          .get(idAlat, interaction.user.id);

        if (!alat) {
          return interaction.update(buatTampilanJual(interaction.user.id, 'Peralatan tidak ditemukan atau sudah terpakai.'));
        }

        const modalJualAlat = new ModalBuilder()
          .setCustomId(`modal_rpg_jual_alat:${alat.id}`)
          .setTitle(`Jual ${alat.nama_alat} (Baru)`);

        const inputHargaAlat = new TextInputBuilder()
          .setCustomId('jual_harga_alat')
          .setLabel('Harga Jual Peralatan (dalam Koin)')
          .setPlaceholder('Contoh: 120')
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        modalJualAlat.addComponents(new ActionRowBuilder().addComponents(inputHargaAlat));
        return await interaction.showModal(modalJualAlat);
      }

      // 2. Jika yang dipilih adalah Bahan Baku ('bahan:NamaItem')
      const namaItemDipilih = pilihanJual.startsWith('bahan:') ? pilihanJual.split(':')[1] : pilihanJual;
      const stok = db
        .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
        .get(interaction.user.id, namaItemDipilih);

      if (!stok || stok.jumlah <= 0) {
        return interaction.update(buatTampilanJual(interaction.user.id, `Stok ${namaItemDipilih} sudah habis.`));
      }

      const modalJual = new ModalBuilder()
        .setCustomId(`modal_rpg_jual:${namaItemDipilih}`)
        .setTitle(`Jual ${namaItemDipilih} (Stok: ${stok.jumlah})`);

      const inputJumlah = new TextInputBuilder()
        .setCustomId('jual_jumlah')
        .setLabel(`Jumlah Dijual (Maksimal ${stok.jumlah} buah)`)
        .setPlaceholder(`Contoh: 1 atau ${stok.jumlah}`)
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const inputHarga = new TextInputBuilder()
        .setCustomId('jual_harga')
        .setLabel('Harga Total (dalam Koin)')
        .setPlaceholder('Contoh: 45')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modalJual.addComponents(
        new ActionRowBuilder().addComponents(inputJumlah),
        new ActionRowBuilder().addComponents(inputHarga)
      );

      return await interaction.showModal(modalJual);
    } else if (interaction.customId.startsWith('rpg_select_beli:')) {
      const [, filterItem = 'semua', halamanStr = '1'] = interaction.customId.split(':');
      const halaman = parseInt(halamanStr, 10) || 1;
      const idDagangan = interaction.values[0];
      const dagangan = db.prepare('SELECT * FROM pasar WHERE id = ?').get(idDagangan);

      if (!dagangan) {
        return interaction.update(
          buatTampilanPasar(filterItem, halaman, 'Barang ini sudah tidak tersedia atau dibeli orang lain.')
        );
      }
      if (dagangan.penjual_id === interaction.user.id) {
        return interaction.update(
          buatTampilanPasar(filterItem, halaman, 'Kamu tidak bisa membeli barang daganganmu sendiri.')
        );
      }

      const pembeli = db.prepare('SELECT koin FROM pemain WHERE user_id = ?').get(interaction.user.id);
      if (!pembeli) {
        return interaction.update(
          buatTampilanPasar(filterItem, halaman, 'Kamu belum mendaftar. Pilih Daftar Karakter terlebih dahulu.')
        );
      }
      if (pembeli.koin < dagangan.harga) {
        return interaction.update(
          buatTampilanPasar(
            filterItem,
            halaman,
            `Koin tidak cukup. Butuh ${dagangan.harga} Koin, saldomu ${pembeli.koin} Koin.`
          )
        );
      }
         if (dagangan.max_durability !== null) {
          db.prepare(`
            INSERT INTO peralatan_pemain (user_id, nama_alat, durability, max_durability, dipakai, kondisi)
            VALUES (?, ?, ?, ?, 0, 'baru')
          `).run(interaction.user.id, dagangan.nama_item, dagangan.durability, dagangan.max_durability);
        


        if (totalAlatPembeli >= 5) {
          return interaction.update(
            buatTampilanPasar(filterItem, halaman, 'Slot peralatanmu penuh (5/5). Buang peralatan lama di Tas terlebih dahulu.')
          );
        }
      }
      // ... (saat INSERT ke peralatan_pemain, isi dipakai dengan 0) ...


      db.prepare('UPDATE pemain SET koin = koin - ? WHERE user_id = ?').run(dagangan.harga, interaction.user.id);
      db.prepare('UPDATE pemain SET koin = koin + ? WHERE user_id = ?').run(dagangan.harga, dagangan.penjual_id);

      // Cek apakah yang dibeli adalah Peralatan Baru atau Bahan Baku
      if (dagangan.max_durability !== null) {
        db.prepare(`
          INSERT INTO peralatan_pemain (user_id, nama_alat, durability, max_durability, dipakai, kondisi)
          VALUES (?, ?, ?, ?, 1, 'baru')
        `).run(interaction.user.id, dagangan.nama_item, dagangan.durability, dagangan.max_durability);
      } else {
        db.prepare(`
          INSERT INTO inventori (user_id, nama_item, jumlah)
          VALUES (?, ?, ?)
          ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
        `).run(interaction.user.id, dagangan.nama_item, dagangan.jumlah);
      }

      db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

      tambahProgresMisi(interaction.user.id, 'beli');
      tambahProgresMisi(dagangan.penjual_id, 'terjual');

      const infoPembeli = tambahExpKarakter(interaction.user.id, 15);
      tambahExpKarakter(dagangan.penjual_id, 15);

      const teksNaikLevel = infoPembeli?.naikLevel ? ` | Naik ke Lv.${infoPembeli.level}!` : '';
      return interaction.update(
        buatTampilanPasar(
          filterItem,
          halaman,
          `Berhasil membeli ${dagangan.jumlah}x ${dagangan.nama_item} seharga ${dagangan.harga} Koin (+15 EXP${teksNaikLevel}).`
        )
      );
    } else if (interaction.customId === 'rpg_select_tarik') {
      const idDagangan = interaction.values[0];
      const dagangan = db
        .prepare('SELECT * FROM pasar WHERE id = ? AND penjual_id = ?')
        .get(idDagangan, interaction.user.id);

      if (!dagangan) {
        return interaction.update(
          buatTampilanJual(interaction.user.id, 'Dagangan tidak ditemukan (kemungkinan baru saja terjual).')
        );
      }

      // Kembalikan ke tabel peralatan_pemain jika alat, atau inventori jika bahan baku
      if (dagangan.max_durability !== null) {
     db.prepare(`
       INSERT INTO peralatan_pemain (user_id, nama_alat, durability, max_durability, dipakai, kondisi)
       VALUES (?, ?, ?, ?, 0, 'baru')
     `).run(interaction.user.id, dagangan.nama_item, dagangan.durability, dagangan.max_durability);
      } else {
        db.prepare(`
          INSERT INTO inventori (user_id, nama_item, jumlah)
          VALUES (?, ?, ?)
          ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
        `).run(interaction.user.id, dagangan.nama_item, dagangan.jumlah);
      }

      db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

      return interaction.update(
        buatTampilanJual(interaction.user.id, `Berhasil menarik ${dagangan.jumlah}x ${dagangan.nama_item} kembali ke tas.`)
      );
    }
  }

  // Menangani Submit Formulir Jual
  else if (interaction.isModalSubmit()) {
    // A. Submit Jual Peralatan Baru
    if (interaction.customId.startsWith('modal_rpg_jual_alat:')) {
      const idAlat = interaction.customId.split(':')[1];
      const harga = parseInt(interaction.fields.getTextInputValue('jual_harga_alat').trim(), 10);

      if (isNaN(harga) || harga <= 0) {
        return interaction.update(buatTampilanJual(interaction.user.id, 'Harga jual harus angka minimal 1 Koin.'));
      }

      const alat = db
        .prepare("SELECT id, nama_alat, durability, max_durability FROM peralatan_pemain WHERE id = ? AND user_id = ? AND kondisi = 'baru'")
        .get(idAlat, interaction.user.id);

      if (!alat) {
        return interaction.update(buatTampilanJual(interaction.user.id, 'Peralatan tidak tersedia atau sudah terpakai.'));
      }

      db.prepare('DELETE FROM peralatan_pemain WHERE id = ?').run(alat.id);
      db.prepare(`
        INSERT INTO pasar (penjual_id, nama_item, jumlah, harga, durability, max_durability, kondisi)
        VALUES (?, ?, 1, ?, ?, ?, 'baru')
      `).run(interaction.user.id, alat.nama_alat, harga, alat.durability, alat.max_durability);

      return interaction.update(
        buatTampilanJual(interaction.user.id, `Berhasil memajang ${alat.nama_alat} (Baru) seharga ${harga} Koin.`)
      );
    }

    // B. Submit Jual Bahan Baku
    if (interaction.customId.startsWith('modal_rpg_jual:')) {
      const namaItemRapih = interaction.customId.split(':')[1];
      const jumlah = parseInt(interaction.fields.getTextInputValue('jual_jumlah').trim(), 10);
      const harga = parseInt(interaction.fields.getTextInputValue('jual_harga').trim(), 10);

      if (isNaN(jumlah) || jumlah <= 0) {
        return interaction.update(buatTampilanJual(interaction.user.id, 'Jumlah barang harus angka minimal 1.'));
      }
      if (isNaN(harga) || harga <= 0) {
        return interaction.update(buatTampilanJual(interaction.user.id, 'Harga total harus angka minimal 1 Koin.'));
      }

      const cekStok = db
        .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
        .get(interaction.user.id, namaItemRapih);

      if (!cekStok || cekStok.jumlah < jumlah) {
        return interaction.update(buatTampilanJual(interaction.user.id, `Stok ${namaItemRapih} di tasmu tidak cukup.`));
      }

      db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
        .run(jumlah, interaction.user.id, namaItemRapih);

      db.prepare('INSERT INTO pasar (penjual_id, nama_item, jumlah, harga) VALUES (?, ?, ?, ?)')
        .run(interaction.user.id, namaItemRapih, jumlah, harga);

      return interaction.update(
        buatTampilanJual(interaction.user.id, `Berhasil memajang ${jumlah}x ${namaItemRapih} seharga ${harga} Koin.`)
      );
    }
  }
}

module.exports = { handlePasar };
