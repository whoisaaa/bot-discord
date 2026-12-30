const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const db = require('../database');
const { formatItem } = require('../utils/emoji');
const { tambahProgresMisi } = require('../utils/misi');


function buatTampilanPasar(pesanStatus = null, filterItem = 'semua') {
  const daftarDagangan =
    filterItem === 'semua'
      ? db.prepare('SELECT id, penjual_id, nama_item, jumlah, harga FROM pasar').all()
      : db.prepare('SELECT id, penjual_id, nama_item, jumlah, harga FROM pasar WHERE nama_item = ?').all(filterItem);

  const menuFilter = new StringSelectMenuBuilder()
    .setCustomId('rpg_select_filter_pasar')
    .setPlaceholder(`🔍 Filter Barang: ${filterItem === 'semua' ? 'Semua Barang' : filterItem}`)
    .addOptions(
      new StringSelectMenuOptionBuilder().setLabel('Tampilkan Semua Barang').setEmoji('🌐').setValue('semua'),
      new StringSelectMenuOptionBuilder().setLabel('Filter: Besi').setEmoji('⛓️').setValue('Besi'),
      new StringSelectMenuOptionBuilder().setLabel('Filter: Kayu').setEmoji('🪵').setValue('Kayu'),
      new StringSelectMenuOptionBuilder().setLabel('Filter: Tali Serat').setEmoji('🧶').setValue('Tali Serat'),
      new StringSelectMenuOptionBuilder().setLabel('Filter: Kulit').setEmoji('🧥').setValue('Kulit'),
      new StringSelectMenuOptionBuilder().setLabel('Filter: Daging').setEmoji('🥩').setValue('Daging')
    );

  const barisMenuFilter = new ActionRowBuilder().addComponents(menuFilter);

  if (daftarDagangan.length === 0) {
    const kosongEmbed = new EmbedBuilder()
      .setColor(0x95a5a6)
      .setTitle('🛒 Papan Pasar Server')
      .setDescription(
        filterItem === 'semua'
          ? '🏪 Papan pasar saat ini kosong! Belum ada barang yang dijual.'
          : `🔍 Tidak ada dagangan **${formatItem(filterItem)}** di pasar saat ini. Pilih filter lain di bawah:`
      );

    if (pesanStatus) {
      kosongEmbed.setFooter({ text: pesanStatus });
    }

    return {
      content: null,
      embeds: [kosongEmbed],
      components: filterItem === 'semua' ? [] : [barisMenuFilter],
    };
  }

  const teksPasar = daftarDagangan
    .map((item, idx) => `${idx + 1}. ${formatItem(item.nama_item)} (**${item.jumlah}x**) — **${item.harga} 💰**`)
    .join('\n');

  const pasarEmbed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(filterItem === 'semua' ? '🛒 Papan Pasar Server' : `🛒 Pasar — Kategori: ${formatItem(filterItem)}`)
    .setDescription(
      `${teksPasar}\n\n` +
        'Pilih paket barang pada menu pertama untuk langsung membeli, atau saring kategori barang pada menu kedua:'
    );

  if (pesanStatus) {
    pasarEmbed.setFooter({ text: pesanStatus });
  }

  const menuBeli = new StringSelectMenuBuilder()
    .setCustomId('rpg_select_beli')
    .setPlaceholder('🛒 Pilih barang yang ingin dibeli...')
    .addOptions(
      daftarDagangan.slice(0, 25).map((item) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(`${item.nama_item} (${item.jumlah}x) — ${item.harga} Koin`)
          .setDescription('Klik untuk langsung membeli paket barang ini')
          .setValue(String(item.id))
      )
    );

  const barisMenuBeli = new ActionRowBuilder().addComponents(menuBeli);

  return {
    content: null,
    embeds: [pasarEmbed],
    components: [barisMenuBeli, barisMenuFilter],
  };
}

function buatTampilanJual(userId, pesanStatus = null) {
  const daftarItem = db
    .prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ? AND jumlah > 0')
    .all(userId);

  const daganganSaya = db
    .prepare('SELECT id, nama_item, jumlah, harga FROM pasar WHERE penjual_id = ?')
    .all(userId);

  if (daftarItem.length === 0 && daganganSaya.length === 0) {
    const kosongEmbed = new EmbedBuilder()
      .setColor(0xe67e22)
      .setTitle('🏪 Etalase Penjualan & Dagangan Aktif')
      .setDescription('🎒 Tas kamu kosong dan kamu tidak memiliki dagangan aktif di pasar!');

    if (pesanStatus) kosongEmbed.setFooter({ text: pesanStatus });
    return { content: null, embeds: [kosongEmbed], components: [] };
  }

  const teksTas =
    daftarItem.length > 0
      ? daftarItem.map((item) => `• ${formatItem(item.nama_item)}: **${item.jumlah} buah**`).join('\n')
      : '*Tas kosong*';

  const teksDagangan =
    daganganSaya.length > 0
      ? daganganSaya
          .map((d, idx) => `${idx + 1}. ${formatItem(d.nama_item)} (**${d.jumlah}x**) — **${d.harga} 💰**`)
          .join('\n')
      : '*Tidak ada barang yang sedang dijual*';

  const jualEmbed = new EmbedBuilder()
    .setColor(0xe67e22)
    .setTitle('🏪 Etalase Penjualan & Dagangan Aktif')
    .addFields(
      { name: '🎒 Isi Tas Kamu', value: teksTas, inline: false },
      { name: '📋 Daganganmu di Pasar', value: teksDagangan, inline: false }
    );

  if (pesanStatus) {
    jualEmbed.setFooter({ text: pesanStatus });
  }

  const barisKomponen = [];

  if (daftarItem.length > 0) {
    const menuJual = new StringSelectMenuBuilder()
      .setCustomId('rpg_select_jual')
      .setPlaceholder('📝 Pilih barang di tas untuk dijual...')
      .addOptions(
        daftarItem.slice(0, 25).map((item) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(`${item.nama_item} (Stok: ${item.jumlah})`)
            .setDescription('Klik untuk mengatur jumlah & harga jual')
            .setValue(item.nama_item)
        )
      );
    barisKomponen.push(new ActionRowBuilder().addComponents(menuJual));
  }

  if (daganganSaya.length > 0) {
    const menuTarik = new StringSelectMenuBuilder()
      .setCustomId('rpg_select_tarik')
      .setPlaceholder('🗑️ Pilih dagangan untuk ditarik kembali...')
      .addOptions(
        daganganSaya.slice(0, 25).map((d) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(`${d.nama_item} (${d.jumlah}x) — ${d.harga} Koin`)
            .setDescription('Klik untuk membatalkan penjualan & kembalikan ke tas')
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
  if (pilihan === 'jual') {
    return interaction.reply({ ...buatTampilanJual(interaction.user.id), ephemeral: true });
  } else if (pilihan === 'beli') {
    return interaction.reply({ ...buatTampilanPasar(), ephemeral: true });
  }

  // 1. Menangani semua Dropdown di Pasar (isStringSelectMenu)
  if (interaction.isStringSelectMenu()) {
    if (interaction.customId === 'rpg_select_jual') {
      const namaItemDipilih = interaction.values[0];
      const stok = db
        .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
        .get(interaction.user.id, namaItemDipilih);

      if (!stok || stok.jumlah <= 0) {
        return interaction.update(buatTampilanJual(interaction.user.id, `❌ Stok ${namaItemDipilih} sudah habis!`));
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
    } else if (interaction.customId === 'rpg_select_beli') {
      const idDagangan = interaction.values[0];
      const dagangan = db.prepare('SELECT * FROM pasar WHERE id = ?').get(idDagangan);

      if (!dagangan) {
        return interaction.update(buatTampilanPasar('❌ Barang ini sudah tidak tersedia atau dibeli orang lain!'));
      }
      if (dagangan.penjual_id === interaction.user.id) {
        return interaction.update(buatTampilanPasar('❌ Kamu tidak bisa membeli barang daganganmu sendiri!'));
      }

      const pembeli = db.prepare('SELECT koin FROM pemain WHERE user_id = ?').get(interaction.user.id);
      if (!pembeli) {
        return interaction.update(buatTampilanPasar('❌ Kamu belum mendaftar! Pilih Daftar Karakter terlebih dahulu.'));
      }
      if (pembeli.koin < dagangan.harga) {
        return interaction.update(
          buatTampilanPasar(`❌ Koin tidak cukup! Butuh ${dagangan.harga} Koin, koinmu ${pembeli.koin} Koin.`)
        );
      }

      db.prepare('UPDATE pemain SET koin = koin - ? WHERE user_id = ?').run(dagangan.harga, interaction.user.id);
      db.prepare('UPDATE pemain SET koin = koin + ? WHERE user_id = ?').run(dagangan.harga, dagangan.penjual_id);
      db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
      `).run(interaction.user.id, dagangan.nama_item, dagangan.jumlah);
      db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

      tambahProgresMisi(interaction.user.id, 'beli');

      return interaction.update(
        buatTampilanPasar(`✅ Berhasil membeli ${dagangan.jumlah}x ${dagangan.nama_item} seharga ${dagangan.harga} Koin!`)
      );
    } else if (interaction.customId === 'rpg_select_tarik') {
      const idDagangan = interaction.values[0];
      const dagangan = db
        .prepare('SELECT * FROM pasar WHERE id = ? AND penjual_id = ?')
        .get(idDagangan, interaction.user.id);

      if (!dagangan) {
        return interaction.update(
          buatTampilanJual(interaction.user.id, '❌ Dagangan tidak ditemukan (mungkin baru saja terjual!).')
        );
      }

      db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
      `).run(interaction.user.id, dagangan.nama_item, dagangan.jumlah);

      db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

      return interaction.update(
        buatTampilanJual(interaction.user.id, `✅ Berhasil menarik ${dagangan.jumlah}x ${dagangan.nama_item} kembali ke tas!`)
      );
    } else if (interaction.customId === 'rpg_select_filter_pasar') {
      const filterDipilih = interaction.values[0];
      return interaction.update(buatTampilanPasar(null, filterDipilih));
    }
  }

  // 2. Menangani Submit Formulir Jual (isModalSubmit)
  else if (interaction.isModalSubmit()) {
    if (interaction.customId.startsWith('modal_rpg_jual:')) {
        const { tambahProgresMisi } = require('../utils/misi');
        const namaItemRapih = interaction.customId.split(':')[1];
        const jumlah = parseInt(interaction.fields.getTextInputValue('jual_jumlah').trim(), 10);
        const harga = parseInt(interaction.fields.getTextInputValue('jual_harga').trim(), 10);

        if (isNaN(jumlah) || jumlah <= 0) {
            return interaction.update(buatTampilanJual(interaction.user.id, '❌ Jumlah barang harus angka minimal 1!'));
        }
        if (isNaN(harga) || harga <= 0) {
            return interaction.update(buatTampilanJual(interaction.user.id, '❌ Harga total harus angka minimal 1 Koin!'));
        }

        const cekStok = db
            .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
            .get(interaction.user.id, namaItemRapih);

        if (!cekStok || cekStok.jumlah < jumlah) {
            return interaction.update(
            buatTampilanJual(interaction.user.id, `❌ Stok ${namaItemRapih} di tasmu tidak cukup!`)
            );
        }

        db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
            .run(jumlah, interaction.user.id, namaItemRapih);

        db.prepare('INSERT INTO pasar (penjual_id, nama_item, jumlah, harga) VALUES (?, ?, ?, ?)')
            .run(interaction.user.id, namaItemRapih, jumlah, harga);

        tambahProgresMisi(interaction.user.id, 'jual');

        return interaction.update(
            buatTampilanJual(interaction.user.id, `✅ Berhasil memajang ${jumlah}x ${namaItemRapih} seharga ${harga} Koin!`)
        );
    }
  }
}

module.exports = { handlePasar };
