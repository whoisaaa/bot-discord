const { 
  EmbedBuilder, 
  ActionRowBuilder, 
  StringSelectMenuBuilder, 
  StringSelectMenuOptionBuilder 
} = require('discord.js');

module.exports = {
  name: '!setupgame',
  description: 'Memunculkan panel menu interaktif game RPG',
  async execute(message, args) {
    const gameEmbed = new EmbedBuilder()
      .setColor(0x2ecc71)
      .setTitle('Pusat Kendali Petualangan & Ekonomi')
      .setDescription(
        'Selamat datang di dunia ekonomi berbasis pemain!\n\n' +
        'Pilih aksi pada menu di bawah ini (hasil hanya dilihat oleh kamu sendiri):\n\n' +
        '• **Daftar Karakter:** Buat akun baru (Modal 100 Koin)\n' +
        '• **Pilih Job:** Pilih 1 dari 5 profesi harian\n' +
        '• **Kerja:** Kumpulkan bahan mentah sesuai profesi\n' +
        '• **Craft Alat:** Rakit alat kerja untuk hasil 2x lipat\n' +
        '• **Cek Tas & Profil:** Lihat koin, energi, dan isi tas\n' +
        '• **Cek Pasar & Leaderboard:** Pantau perdagangan & peringkat'
      )
      .setFooter({ text: 'Pilih salah satu aksi pada menu dropdown di bawah' });

    // Membuat Menu Dropdown (Select Menu)
    const menuAksi = new StringSelectMenuBuilder()
      .setCustomId('rpg_menu_utama')
      .setPlaceholder('Pilih aksi...')
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel('Daftar Karakter')
          .setDescription('Buat karakter petualang baru')
          .setValue('daftar'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Pilih Job')
          .setDescription('Pilih profesi harianmu')
          .setValue('pilihjob'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Kerja')
          .setDescription('Bekerja mencari bahan mentah')
          .setValue('kerja'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Craft Alat')
          .setDescription('Rakit alat kerja dari bahan di tas')
          .setValue('craft'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Cek Tas & Profil')
          .setDescription('Lihat koin, energi, dan barangmu')
          .setValue('tas'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Cek Pasar')
          .setDescription('Lihat daftar dagangan pemain lain')
          .setValue('pasar'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Leaderboard')
          .setDescription('Lihat peringkat pemain terkaya')
          .setValue('leaderboard')
      );

    const barisMenu = new ActionRowBuilder().addComponents(menuAksi);

    await message.channel.send({
      embeds: [gameEmbed],
      components: [barisMenu],
    });
  },
};
