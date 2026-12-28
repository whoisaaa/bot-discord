const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');
const db = require('../database');
const { hitungRegenEnergi } = require('../utils/energi');

async function handleRpgInteraction(interaction) {
  if (!interaction.isStringSelectMenu()) return;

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
        .map((item) => `**[ID: ${item.id}]** ${item.nama_item} (${item.jumlah}x) — **${item.harga} Koin** | Penjual: <@${item.penjual_id}>`)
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

    // Placeholder sementara untuk opsi yang belum dikerjakan
    else {
      return interaction.reply({
        content: `Fitur **${pilihan}** sedang dalam tahap pemasangan!`,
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
  }
}

module.exports = { handleRpgInteraction };
