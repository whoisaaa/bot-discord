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
      .setColor(0xd4af37)
      .setTitle('NusaNiaga — Pusat Petualangan & Ekonomi')
      .setThumbnail(message.client.user.displayAvatarURL())
      .setDescription(
        'Selamat datang di dunia ekonomi berbasis pemain. Setiap profesi saling bergantung—bekerja, berdagang di pasar, dan rakit alat terbaikmu.\n\n' +
          '**Panduan Menu Aksi**\n\n' +
          '> **Daftar Karakter**\n' +
          '> Buat akun baru *(Modal 100 Koin & 100 Energi)*\n\n' +
          '> **Pilih Job**\n' +
          '> Pilih 1 dari 5 profesi *(Reset tiap pergantian hari)*\n\n' +
          '> **Kerja**\n' +
          '> Kumpulkan bahan mentah sesuai profesimu\n\n' +
          '> **Craft Alat**\n' +
          '> Rakit alat kerja untuk hasil panen 2x lipat\n\n' +
          '> **Pulihkan Energi**\n' +
          '> Makan daging atau beristirahat di penginapan\n\n' +
          '> **Cek Tas & Profil**\n' +
          '> Lihat koin, energi, dan isi inventori\n\n' +
          '> **Jual Barang**\n' +
          '> Kelola isi tas & dagangan aktif di pasar\n\n' +
          '> **Beli & Cari Barang**\n' +
          '> Telusuri pasar & beli kebutuhanmu\n\n' +
          '> **Daily & Misi Harian**\n' +
          '> Klaim absen dan hadiah misi harian\n\n' +
          '> **Leaderboard**\n' +
          '> Peringkat 5 pemain terkaya di server'
      )
      .setFooter({ text: 'Pilih aksi pada menu di bawah • Seluruh balasan bersifat pribadi' });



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
