const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');

module.exports = {
  name: '!setupgame',
  description: 'Memunculkan panel menu interaktif game RPG',
  async execute(message, args) {
    const gameEmbed = new EmbedBuilder()
      .setColor(0xf1c40f) // Warna emas
      .setTitle('⚔️ Pusat Kendali Petualangan & Ekonomi')
      .setDescription(
        'Selamat datang di dunia ekonomi berbasis pemain! Setiap profesi saling membutuhkan—bekerja, berdagang di pasar, dan rakit alat terbaikmu.\n\n' +
          '📌 **Panduan Menu Aksi:**\n' +
          '> 📝 **Daftar Karakter:** \nBuat akun baru *(Modal 100 💰 & 100 ⚡)*\n' +
          '> 🎭 **Pilih Job:** \nPilih 1 dari 5 profesi *(Reset tiap ganti hari)*\n' +
          '> ⚒️ **Kerja:** \nKumpulkan bahan mentah sesuai profesimu\n' +
          '> 🛠️ **Craft Alat:** \nRakit alat kerja untuk hasil panen 2x lipat\n' +
          '> 🔋 **Pulihkan energi:** \nMakan dan beristrahat untuk memulihkan energi\n' +
          '> 🎒 **Cek Tas & Profil:** \nLihat koin, energi, dan isi inventori\n' +
          '> 🏪 **Jual Barang:** \nCek isi tas & pajang barang ke pasar\n' +
          '> 🛒 **Beli & Cari Barang:** \nTelusuri pasar & beli kebutuhanmu\n' +
          '> 🏆 **Leaderboard:** \nPeringkat 5 petualang terkaya di server'
      )
      .setFooter({ text: 'Pilih salah satu aksi pada menu dropdown di bawah • Balasan bersifat pribadi' });

    const menuAksi = new StringSelectMenuBuilder()
      .setCustomId('rpg_menu_utama')
      .setPlaceholder('🎮 Pilih aksi petualanganmu di sini...')
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel('Daftar Karakter')
          .setDescription('Buat karakter petualang baru')
          .setEmoji('📝')
          .setValue('daftar'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Pilih Job')
          .setDescription('Pilih 1 dari 5 profesi harianmu')
          .setEmoji('🎭')
          .setValue('pilihjob'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Kerja')
          .setDescription('Bekerja mencari bahan mentah')
          .setEmoji('⚒️')
          .setValue('kerja'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Craft Alat')
          .setDescription('Rakit alat kerja dari bahan di tas')
          .setEmoji('🛠️')
          .setValue('craft'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Cek Tas & Profil')
          .setDescription('Lihat koin, energi, dan barangmu')
          .setEmoji('🎒')
          .setValue('tas'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Pulihkan Energi')
          .setDescription('Makan Daging (+30 ⚡) atau Istirahat (25 💰)')
          .setEmoji('⚡')
          .setValue('energi'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Jual Barang')
          .setDescription('Lihat isi tas & buka formulir jual')
          .setEmoji('🏪')
          .setValue('jual'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Beli & Cari Barang')
          .setDescription('Lihat pasar, cari barang, & beli')
          .setEmoji('🛒')
          .setValue('beli'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Daily & Misi Harian')
          .setDescription('Klaim bonus absen & hadiah misi kerja harian')
          .setEmoji('📅')
          .setValue('daily'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Leaderboard')
          .setDescription('Lihat peringkat pemain terkaya')
          .setEmoji('🏆')
          .setValue('leaderboard')
      );

    const barisMenu = new ActionRowBuilder().addComponents(menuAksi);

    await message.channel.send({
      embeds: [gameEmbed],
      components: [barisMenu],
    });
  },
};
