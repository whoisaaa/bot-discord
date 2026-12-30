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
const { temaWarna, formatItem, formatProfesi, kartuBelumDaftar } = require('../utils/emoji');
const { tambahProgresMisi } = require('../utils/misi');


function buatTampilanPasar(pesanStatus = null, filterItem = 'semua') {
  const daftarDagangan =
    filterItem === 'semua'
      ? db.prepare('SELECT id, penjual_id, nama_item, jumlah, harga FROM pasar').all()
      : db.prepare('SELECT id, penjual_id, nama_item, jumlah, harga FROM pasar WHERE nama_item = ?').all(filterItem);

  const menuFilter = new StringSelectMenuBuilder()
    .setCustomId('rpg_select_filter_pasar')
    .setPlaceholder(`Filter Kategori: ${filterItem === 'semua' ? 'Semua Barang' : filterItem}`)
    .addOptions(
      new StringSelectMenuOptionBuilder().setLabel('Semua Barang').setValue('semua'),
      new StringSelectMenuOptionBuilder().setLabel('Besi').setValue('Besi'),
      new StringSelectMenuOptionBuilder().setLabel('Kayu').setValue('Kayu'),
      new StringSelectMenuOptionBuilder().setLabel('Tali Serat').setValue('Tali Serat'),
      new StringSelectMenuOptionBuilder().setLabel('Kulit').setValue('Kulit'),
      new StringSelectMenuOptionBuilder().setLabel('Daging').setValue('Daging')
    );

  const barisMenuFilter = new ActionRowBuilder().addComponents(menuFilter);

  if (daftarDagangan.length === 0) {
    const kosongEmbed = new EmbedBuilder()
      .setColor(temaWarna.marun)
      .setTitle(filterItem === 'semua' ? 'Papan Pasar NusaNiaga' : `Papan Pasar — Kategori ${formatItem(filterItem)}`)
      .setDescription(
        filterItem === 'semua'
          ? '> *Papan pasar saat ini kosong. Belum ada barang yang dijual.*'
          : `> *Tidak ada dagangan **${formatItem(filterItem)}** di pasar saat ini. Pilih kategori lain di bawah.*`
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
    .map((item, idx) => `> ${idx + 1}. ${formatItem(item.nama_item)} (**${item.jumlah}x**) — **${item.harga} Koin**`)
    .join('\n');

  const pasarEmbed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle(filterItem === 'semua' ? 'Papan Pasar NusaNiaga' : `Papan Pasar — Kategori ${formatItem(filterItem)}`)
    .setDescription(
      `**Daftar Barang Tersedia**\n${teksPasar}\n\n` +
        '*Pilih paket barang pada menu pertama untuk membeli, atau saring kategori pada menu kedua.*'
    );

  if (pesanStatus) {
    pasarEmbed.setFooter({ text: pesanStatus });
  }

    const menuBeli = new StringSelectMenuBuilder()
    .setCustomId(`rpg_select_beli:${filterItem}`)
    .setPlaceholder('Pilih barang yang ingin dibeli...')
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
      .setColor(temaWarna.marun)
      .setTitle('Etalase Penjualan & Dagangan Aktif')
      .setDescription('> *Tas kamu kosong dan kamu tidak memiliki dagangan aktif di pasar.*');

    if (pesanStatus) kosongEmbed.setFooter({ text: pesanStatus });
    return { content: null, embeds: [kosongEmbed], components: [] };
  }

  const teksTas =
    daftarItem.length > 0
      ? daftarItem.map((item) => `> ${formatItem(item.nama_item)} — **${item.jumlah} buah**`).join('\n')
      : '> *Tas kosong*';

  const teksDagangan =
    daganganSaya.length > 0
      ? daganganSaya
          .map((d, idx) => `> ${idx + 1}. ${formatItem(d.nama_item)} (**${d.jumlah}x**) — **${d.harga} Koin**`)
          .join('\n')
      : '> *Tidak ada barang yang sedang dijual*';

  const jualEmbed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle('Etalase Penjualan & Dagangan Aktif')
    .setDescription(
      `**Isi Tas Kamu**\n${teksTas}\n\n` +
        `**Dagangan Aktif di Pasar**\n${teksDagangan}`
    );

  if (pesanStatus) {
    jualEmbed.setFooter({ text: pesanStatus });
  }

  const barisKomponen = [];

  if (daftarItem.length > 0) {
    const menuJual = new StringSelectMenuBuilder()
      .setCustomId('rpg_select_jual')
      .setPlaceholder('Pilih barang di tas untuk dijual...')
      .addOptions(
        daftarItem.slice(0, 25).map((item) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(`${item.nama_item} (Stok: ${item.jumlah})`)
            .setDescription('Atur jumlah & harga jual')
            .setValue(item.nama_item)
        )
      );
    barisKomponen.push(new ActionRowBuilder().addComponents(menuJual));
  }

  if (daganganSaya.length > 0) {
    const menuTarik = new StringSelectMenuBuilder()
      .setCustomId('rpg_select_tarik')
      .setPlaceholder('Pilih dagangan untuk ditarik kembali...')
      .addOptions(
        daganganSaya.slice(0, 25).map((d) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(`${d.nama_item} (${d.jumlah}x) — ${d.harga} Koin`)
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
    } else if (interaction.customId.startsWith('rpg_select_beli:')) {
        const filterItem = interaction.customId.split(':')[1] || 'semua';
        const idDagangan = interaction.values[0];
        const dagangan = db.prepare('SELECT * FROM pasar WHERE id = ?').get(idDagangan);

        if (!dagangan) {
            return interaction.update(
            buatTampilanPasar('Barang ini sudah tidak tersedia atau dibeli orang lain.', filterItem)
            );
        }
        if (dagangan.penjual_id === interaction.user.id) {
            return interaction.update(
            buatTampilanPasar('Kamu tidak bisa membeli barang daganganmu sendiri.', filterItem)
            );
        }

        const pembeli = db.prepare('SELECT koin FROM pemain WHERE user_id = ?').get(interaction.user.id);
        if (!pembeli) {
            return interaction.update(
            buatTampilanPasar('Kamu belum mendaftar. Pilih Daftar Karakter terlebih dahulu.', filterItem)
            );
        }
        if (pembeli.koin < dagangan.harga) {
            return interaction.update(
            buatTampilanPasar(
                `Koin tidak cukup. Butuh ${dagangan.harga} Koin, saldomu ${pembeli.koin} Koin.`,
                filterItem
            )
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
            buatTampilanPasar(
            `Berhasil membeli ${dagangan.jumlah}x ${dagangan.nama_item} seharga ${dagangan.harga} Koin.`,
            filterItem
            )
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
