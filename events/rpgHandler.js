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
const { hitungRegenEnergi } = require('../utils/energi');
const { formatItem, formatProfesi } = require('../utils/emoji');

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

  // 1. Jika pasar (atau hasil filter) kosong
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
      // Tetap tampilkan menu filter jika user sedang memfilter barang tertentu
      components: filterItem === 'semua' ? [] : [barisMenuFilter],
    };
  }

  // 2. Jika ada barang tersedia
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
    return { embeds: [kosongEmbed], components: [] };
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

  // MENU 1: Dropdown Pilih Item dari Tas untuk Dijual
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

  // MENU 2: Dropdown Pilih Dagangan untuk Ditarik Kembali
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





async function handleRpgInteraction(interaction) {
  // =========================================================
  // 1. MENU UTAMA GAME (rpg_menu_utama)
  // =========================================================
  if (interaction.customId === 'rpg_menu_utama') {
    const pilihan = interaction.values[0];

    // --- OPSI 1: DAFTAR KARAKTER ---
    if (pilihan === 'daftar') {
      const cekPemain = db.prepare('SELECT user_id FROM pemain WHERE user_id = ?').get(interaction.user.id);

      if (cekPemain) {
        return interaction.reply({
          content: 'Kamu sudah terdaftar sebagai petualang! Pilih **Cek Tas & Profil** untuk melihat statusmu.',
          ephemeral: true,
        });
      }

      db.prepare('INSERT INTO pemain (user_id, nama, terakhir_regen) VALUES (?, ?, ?)')
        .run(interaction.user.id, interaction.user.username, Date.now());

      return interaction.reply({
        content: 'Selamat datang! Akun petualang berhasil dibuat dengan modal **100 Koin** & **100 Energi**. Sekarang pilih **Pilih Job** pada menu!',
        ephemeral: true,
      });
    }

    // --- OPSI 2: PILIH JOB (Memunculkan Dropdown ke-2 berisi 5 Profesi) ---
    else if (pilihan === 'pilihjob') {
      const menuJob = new StringSelectMenuBuilder()
        .setCustomId('rpg_menu_pilih_profesi')
        .setPlaceholder('Pilih profesi harianmu...')
        .addOptions(
          new StringSelectMenuOptionBuilder().setLabel('Penambang').setDescription('Menghasilkan Besi').setValue('penambang'),
          new StringSelectMenuOptionBuilder().setLabel('Penebang Kayu').setDescription('Menghasilkan Kayu').setValue('penebang'),
          new StringSelectMenuOptionBuilder().setLabel('Petani').setDescription('Menghasilkan Tali Serat').setValue('petani'),
          new StringSelectMenuOptionBuilder().setLabel('Peternak').setDescription('Menghasilkan Kulit').setValue('peternak'),
          new StringSelectMenuOptionBuilder().setLabel('Pemburu').setDescription('Menghasilkan Daging').setValue('pemburu')
        );

      return interaction.reply({
        content: 'Silakan pilih profesi yang ingin kamu tekuni hari ini (berlaku sampai pergantian hari):',
        components: [new ActionRowBuilder().addComponents(menuJob)],
        ephemeral: true,
      });
    }

    // --- OPSI 3: CEK TAS & PROFIL ---
    else if (pilihan === 'tas') {
      const pemain = hitungRegenEnergi(interaction.user.id);

      if (!pemain) {
        return interaction.reply({
          content: 'Kamu belum memiliki karakter! Pilih **Daftar Karakter** terlebih dahulu.',
          ephemeral: true,
        });
      }

      const daftarItem = db
        .prepare('SELECT nama_item, jumlah FROM inventori WHERE user_id = ? AND jumlah > 0')
        .all(interaction.user.id);

      const teksInventori =
        daftarItem.length > 0
          ? daftarItem.map((item) => `• **${item.nama_item}**: ${item.jumlah} buah`).join('\n')
          : 'Tas masih kosong.';

      const tasEmbed = new EmbedBuilder()
        .setColor(0x2ecc71)
        .setTitle(`Profil & Tas: ${interaction.user.username}`)
        .addFields(
          { name: 'Profesi', value: `${pemain.profesi || 'Belum memilih'}`, inline: true },
          { name: 'Koin', value: `${pemain.koin} Koin`, inline: true },
          { name: 'Energi', value: `${pemain.energi} / 100`, inline: true },
          {
            name: 'Status Alat',
            value: `${pemain.punya_alat === 1 ? 'Sudah Punya Alat' : 'Tidak punya alat'}`,
            inline: false,
          },
          { name: 'Barang', value: teksInventori, inline: false }
        );

      return interaction.reply({ embeds: [tasEmbed], ephemeral: true });
    }else if (pilihan === 'kerja') {
      const dataPemain = hitungRegenEnergi(interaction.user.id);
      if (!dataPemain || !dataPemain.profesi) {
        return interaction.reply({ content: 'Pilih profesi terlebih dahulu melalui menu **Pilih Job**!', ephemeral: true });
      }

      const jedaWaktu = 30000;
      const selisih = Date.now() - dataPemain.terakhir_kerja;
      if (selisih < jedaWaktu) {
        const sisaDetik = Math.ceil((jedaWaktu - selisih) / 1000);
        return interaction.reply({ content: `Kamu masih kelelahan! Tunggu **${sisaDetik} detik** lagi.`, ephemeral: true });
      }

      if (dataPemain.energi < 20) {
        return interaction.reply({ content: 'Energi kamu habis (butuh minimal 20 Energi)!', ephemeral: true });
      }

      const hasilProfesi = {
        penambang: 'Besi',
        penebang: 'Kayu',
        petani: 'Tali Serat',
        peternak: 'Kulit',
        pemburu: 'Daging',
      };
      const itemDidapat = hasilProfesi[dataPemain.profesi];
      const jumlahDidapat = dataPemain.punya_alat === 1
        ? Math.floor(Math.random() * 2) + 3
        : Math.floor(Math.random() * 2) + 1;

      db.prepare('UPDATE pemain SET energi = energi - 20, terakhir_kerja = ? WHERE user_id = ?')
        .run(Date.now(), interaction.user.id);

      db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
      `).run(interaction.user.id, itemDidapat, jumlahDidapat);

      return interaction.reply({
        content: `Kamu mendapatkan **${jumlahDidapat} ${itemDidapat}** dari bekerja!\nSisa energi: **${dataPemain.energi - 20}**`,
        ephemeral: true,
      });
    }else if (pilihan === 'pasar') {
      const daftarDagangan = db.prepare('SELECT id, penjual_id, nama_item, jumlah, harga FROM pasar').all();
      if (daftarDagangan.length === 0) {
        return interaction.reply({
          content: 'Papan pasar masih kosong. Gunakan `!jual <item> <jumlah> <harga>` untuk berjualan!',
          ephemeral: true,
        });
      }

      const teksPasar = daftarDagangan
        .map((item, idx) => `${idx + 1}. ${formatItem(item.nama_item)} (**${item.jumlah}x**) — **${item.harga} 💰**`)
        .join('\n');

      const pasarEmbed = new EmbedBuilder()
        .setColor(0xe74c3c)
        .setTitle('Papan Pasar Server')
        .setDescription(teksPasar)
        .setFooter({ text: 'Ketik !beli <ID> untuk membeli barang' });

      return interaction.reply({ embeds: [pasarEmbed], ephemeral: true });
    }else if (pilihan === 'leaderboard') {
      const topPemain = db
        .prepare('SELECT nama, profesi, koin FROM pemain ORDER BY koin DESC LIMIT 5')
        .all();

      if (topPemain.length === 0) {
        return interaction.reply({ content: 'Belum ada pemain yang terdaftar.', ephemeral: true });
      }

      const teksLeaderboard = topPemain
        .map((p, index) => `**${index + 1}. ${p.nama}** (${p.profesi || 'Pengangguran'}) — **${p.koin} Koin**`)
        .join('\n');

      const lbEmbed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle('Top 5 Pemain Terkaya')
        .setDescription(teksLeaderboard);

      return interaction.reply({ embeds: [lbEmbed], ephemeral: true });
    }else if (pilihan === 'craft'){
        const resepAlat = {
        penambang: {
            namaAlat: 'Beliung',
            bahan: [
            { item: 'Kayu', jumlah: 2 },
            { item: 'Daging', jumlah: 2 },
            ],
        },
        penebang: {
            namaAlat: 'Kapak',
            bahan: [
            { item: 'Besi', jumlah: 2 },
            { item: 'Tali Serat', jumlah: 2 },
            ],
        },
        petani: {
            namaAlat: 'Cangkul',
            bahan: [
            { item: 'Besi', jumlah: 2 },
            { item: 'Kayu', jumlah: 2 },
            ],
        },
        peternak: {
            namaAlat: 'Ember & Kandang',
            bahan: [
            { item: 'Kayu', jumlah: 3 },
            { item: 'Tali Serat', jumlah: 2 },
            ],
        },
        pemburu: {
            namaAlat: 'Busur & Panah',
            bahan: [
            { item: 'Kayu', jumlah: 2 },
            { item: 'Kulit', jumlah: 2 },
            { item: 'Tali Serat', jumlah: 1 },
            ],
        },
        };

        const pemain = db.prepare('SELECT * FROM pemain WHERE user_id = ?').get(interaction.user.id);

        if(!pemain){
            return(interaction.reply({ content: 'Lakukan **!pilihjob** terlebih dahulu'}))
        }
        if(pemain.punya_alat === 1){
            return(interaction.reply({ content: 'Kamu sudah memiliki alat kerja untuk profesimu saat ini!', ephemeral: true }))
        }

        const resep = resepAlat[pemain.profesi];

        for (const syarat of resep.bahan) {
        const cekTas = db
            .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
            .get(interaction.user.id, syarat.item);

        if (!cekTas || cekTas.jumlah < syarat.jumlah) {
            const daftarSyarat = resep.bahan.map((b) => `${b.jumlah} ${b.item}`).join(', ');
            return(interaction.reply({ content: `Bahan tidak cukup untuk membuat **${resep.namaAlat}**!\nSyarat bahan: **${daftarSyarat}**. Beli kekurangannya di \`!pasar\`.`}));
        }
        }

        for (const syarat of resep.bahan) {
        db.prepare('UPDATE inventori SET jumlah = jumlah - ? WHERE user_id = ? AND nama_item = ?')
            .run(syarat.jumlah, interaction.user.id, syarat.item);
        }

        db.prepare('UPDATE pemain SET punya_alat = 1 WHERE user_id = ?').run(interaction.user.id);

        interaction.reply({content:`Selesai membuat **${resep.namaAlat}**, Sekarang hasil bekerja meningkat menjadi 3-4 item.`})
    }  
    // --- OPSI JUAL BARANG & KELOLA DAGANGAN ---
    else if (pilihan === 'jual') {
    return interaction.reply({ ...buatTampilanJual(interaction.user.id), ephemeral: true });
    }    
    // --- OPSI BARU: BELI & CARI BARANG DI PASAR ---
        else if (pilihan === 'beli') {
      const tampilan = buatTampilanPasar();
      return interaction.reply({ ...tampilan, ephemeral: true });
    }
    // Placeholder sementara untuk opsi yang belum dikerjakan
    else {
      return interaction.reply({
        content: `Fitur **${pilihan}** sedang dalam tahap pemasangan!`,
        ephemeral: true,
      });
    }
  }

    // =========================================================
  // 3. MENANGANI TOMBOL GAME (isButton)
  // =========================================================
  if (interaction.isButton()) {
    
    // Tombol Membuka Pop-up Pencarian Nama Barang
    if (interaction.customId === 'btn_rpg_modal_cari') {
      const modalCari = new ModalBuilder()
        .setCustomId('modal_rpg_cari')
        .setTitle('Cari Barang di Pasar');

      const inputKataKunci = new TextInputBuilder()
        .setCustomId('cari_nama_item')
        .setLabel('Masukkan Nama Barang yang Dicari')
        .setPlaceholder('Contoh: Besi, Kayu, Daging')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modalCari.addComponents(new ActionRowBuilder().addComponents(inputKataKunci));
      return await interaction.showModal(modalCari);
    } 
  }    // Tombol Membuka Pop-up Beli Berdasarkan ID
    


  // =========================================================
  // 4. MENANGANI PENGIRIMAN POP-UP GAME (isModalSubmit)
  // =========================================================
  else if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith('modal_rpg_jual:')) {
      // Ambil kembali nama barang yang disisipkan setelah tanda ':'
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

      return interaction.update(
        buatTampilanJual(interaction.user.id, `✅ Berhasil memajang ${jumlah}x ${namaItemRapih} seharga ${harga} Koin!`)
      );
    }
        // 1. Saat pengguna mengirimkan Kata Kunci Pencarian Pasar
        else if (interaction.customId === 'modal_rpg_cari') {
      const kataKunci = interaction.fields.getTextInputValue('cari_nama_item').trim();

      const hasilCari = db
        .prepare('SELECT id, penjual_id, nama_item, jumlah, harga FROM pasar WHERE nama_item LIKE ?')
        .all(`%${kataKunci}%`);

      if (hasilCari.length === 0) {
        return interaction.reply({
          content: `🔍 Tidak ditemukan dagangan yang cocok dengan kata kunci **"${kataKunci}"**.`,
          ephemeral: true,
        });
      }

      const teksHasil = hasilCari
        .map((item, idx) => `${idx + 1}. ${formatItem(item.nama_item)} (**${item.jumlah}x**) — **${item.harga} 💰**`)
        .join('\n');

      const hasilEmbed = new EmbedBuilder()
        .setColor(0x9b59b6)
        .setTitle(`🔍 Hasil Pencarian Pasar: "${kataKunci}"`)
        .setDescription(
          `${teksHasil}\n\nPilih paket barang pada menu dropdown di bawah untuk langsung membeli:`
        );

      // Bangun dropdown pembelian langsung dari hasil pencarian
      const menuBeliCari = new StringSelectMenuBuilder()
        .setCustomId('rpg_select_beli')
        .setPlaceholder('🛒 Pilih hasil pencarian untuk dibeli...')
        .addOptions(
          hasilCari.slice(0, 25).map((item) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(`${item.nama_item} (${item.jumlah}x) — ${item.harga} Koin`)
              .setDescription('Klik untuk langsung membeli paket barang ini')
              .setValue(String(item.id))
          )
        );

      const barisMenuCari = new ActionRowBuilder().addComponents(menuBeliCari);
      const barisTombolCariLagi = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('btn_rpg_modal_cari')
          .setLabel('Cari Lagi')
          .setEmoji('🔍')
          .setStyle(ButtonStyle.Primary)
      );

      return interaction.update({
        embeds: [hasilEmbed],
        components: [barisMenuCari, barisTombolCariLagi],
      });

    }

    // 2. Saat pengguna mengirimkan ID Dagangan yang ingin dibeli
    else if (interaction.customId === 'modal_rpg_beli') {
      const idDagangan = parseInt(interaction.fields.getTextInputValue('beli_id_dagangan').trim(), 10);

      if (isNaN(idDagangan) || idDagangan <= 0) {
        return interaction.reply({ content: '❌ Masukkan nomor ID dagangan yang valid!', ephemeral: true });
      }

      const dagangan = db.prepare('SELECT * FROM pasar WHERE id = ?').get(idDagangan);
      if (!dagangan) {
        return interaction.reply({
          content: '❌ ID dagangan tidak ditemukan atau sudah dibeli orang lain!',
          ephemeral: true,
        });
      }
      if (dagangan.penjual_id === interaction.user.id) {
        return interaction.reply({ content: '❌ Kamu tidak bisa membeli barang daganganmu sendiri!', ephemeral: true });
      }

      const pembeli = db.prepare('SELECT koin FROM pemain WHERE user_id = ?').get(interaction.user.id);
      if (!pembeli) {
        return interaction.reply({
          content: '❌ Kamu belum memiliki karakter! Pilih **Daftar Karakter** terlebih dahulu.',
          ephemeral: true,
        });
      }
      if (pembeli.koin < dagangan.harga) {
        return interaction.reply({
          content: `❌ Koin kamu tidak cukup! Butuh **${dagangan.harga} 💰**, koinmu saat ini **${pembeli.koin} 💰**.`,
          ephemeral: true,
        });
      }

      // Eksekusi 4 langkah transaksi SQL
      db.prepare('UPDATE pemain SET koin = koin - ? WHERE user_id = ?').run(dagangan.harga, interaction.user.id);
      db.prepare('UPDATE pemain SET koin = koin + ? WHERE user_id = ?').run(dagangan.harga, dagangan.penjual_id);
      db.prepare(`
        INSERT INTO inventori (user_id, nama_item, jumlah)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
      `).run(interaction.user.id, dagangan.nama_item, dagangan.jumlah);
      db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

      return interaction.reply({
        content: `✅ Berhasil membeli **${dagangan.jumlah}x ${formatItem(dagangan.nama_item)}** seharga **${dagangan.harga} 💰**!`,
        ephemeral: true,
      });
    }

  }
  // =========================================================
  // 2. MENANGANI PILIHAN PROFESI DARI DROPDOWN KE-2
  // =========================================================
  else if (interaction.customId === 'rpg_menu_pilih_profesi') {
    const profesiDipilih = interaction.values[0];
    const hariIni = new Date().toLocaleDateString('en-CA');
    const pemain = db.prepare('SELECT profesi, tanggal_ganti_job FROM pemain WHERE user_id = ?').get(interaction.user.id);

    if (!pemain) {
      return interaction.reply({
        content: 'Kamu belum mendaftar! Pilih **Daftar Karakter** di menu utama terlebih dahulu.',
        ephemeral: true,
      });
    }

    if (pemain.tanggal_ganti_job === hariIni) {
      return interaction.reply({
        content: `Kamu sudah memilih profesi hari ini (**${pemain.profesi}**)! Tunggu besok untuk mengganti profesi lagi.`,
        ephemeral: true,
      });
    }

    db.prepare('UPDATE pemain SET profesi = ?, tanggal_ganti_job = ?, punya_alat = 0 WHERE user_id = ?')
      .run(profesiDipilih, hariIni, interaction.user.id);

    return interaction.reply({
      content: `Profesi kamu hari ini resmi ditetapkan sebagai **${profesiDipilih}**!`,
      ephemeral: true,
    });
  }    else if (interaction.customId === 'rpg_select_beli') {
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

    // Eksekusi 4 langkah transaksi SQL
    db.prepare('UPDATE pemain SET koin = koin - ? WHERE user_id = ?').run(dagangan.harga, interaction.user.id);
    db.prepare('UPDATE pemain SET koin = koin + ? WHERE user_id = ?').run(dagangan.harga, dagangan.penjual_id);
    db.prepare(`
      INSERT INTO inventori (user_id, nama_item, jumlah)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
    `).run(interaction.user.id, dagangan.nama_item, dagangan.jumlah);
    db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

    // Perbarui kartu pasar & tampilkan notifikasi sukses di Footer!
    return interaction.update(
      buatTampilanPasar(`✅ Berhasil membeli ${dagangan.jumlah}x ${dagangan.nama_item} seharga ${dagangan.harga} Koin!`)
    );
  }  else if (interaction.customId === 'rpg_select_tarik') {
  const idDagangan = interaction.values[0];
  const dagangan = db
    .prepare('SELECT * FROM pasar WHERE id = ? AND penjual_id = ?')
    .get(idDagangan, interaction.user.id);

  if (!dagangan) {
    return interaction.update(
      buatTampilanJual(interaction.user.id, '❌ Dagangan tidak ditemukan (mungkin baru saja terjual!).')
    );
  }

  // 1. Kembalikan barang ke tabel inventori
  db.prepare(`
    INSERT INTO inventori (user_id, nama_item, jumlah)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, nama_item) DO UPDATE SET jumlah = jumlah + excluded.jumlah
  `).run(interaction.user.id, dagangan.nama_item, dagangan.jumlah);

  // 2. Hapus dari tabel pasar
  db.prepare('DELETE FROM pasar WHERE id = ?').run(idDagangan);

  return interaction.update(
    buatTampilanJual(interaction.user.id, `✅ Berhasil menarik ${dagangan.jumlah}x ${dagangan.nama_item} kembali ke tas!`)
  );
  }  else if (interaction.customId === 'rpg_select_jual') {
    const namaItemDipilih = interaction.values[0];
    const stok = db
      .prepare('SELECT jumlah FROM inventori WHERE user_id = ? AND nama_item = ?')
      .get(interaction.user.id, namaItemDipilih);

    if (!stok || stok.jumlah <= 0) {
      return interaction.update(buatTampilanJual(interaction.user.id, `❌ Stok ${namaItemDipilih} sudah habis!`));
    }

    // Sisipkan nama item ke dalam customId Modal menggunakan pemisah ':'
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
  }  else if (interaction.customId === 'rpg_select_filter_pasar') {
    const filterDipilih = interaction.values[0];
    return interaction.update(buatTampilanPasar(null, filterDipilih));
  }
}
module.exports = { handleRpgInteraction };
