const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');

function buatPanelUtama(client) {
  const gameEmbed = new EmbedBuilder()
    .setColor(0xd4af37)
    .setTitle('NusaNiaga — Pusat Petualangan & Ekonomi')
    .setThumbnail(client.user.displayAvatarURL())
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
        '> Lihat koin, energi, level, dan isi inventori\n\n' +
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
    .setPlaceholder('Pilih aksi petualanganmu di sini...')
    .addOptions(
      new StringSelectMenuOptionBuilder().setLabel('Daftar Karakter').setEmoji('📝').setDescription('Buat karakter petualang baru').setValue('daftar'),
      new StringSelectMenuOptionBuilder().setLabel('Pilih Job').setEmoji('🎭').setDescription('Pilih 1 dari 5 profesi harianmu').setValue('pilihjob'),
      new StringSelectMenuOptionBuilder().setLabel('Kerja').setEmoji('⚒️').setDescription('Bekerja mencari bahan mentah').setValue('kerja'),
      new StringSelectMenuOptionBuilder().setLabel('Craft Alat').setEmoji('🛠️').setDescription('Rakit alat kerja dari bahan di tas').setValue('craft'),
      new StringSelectMenuOptionBuilder().setLabel('Pulihkan Energi').setEmoji('⚡').setDescription('Makan Daging atau Istirahat').setValue('energi'),
      new StringSelectMenuOptionBuilder().setLabel('Cek Tas & Profil').setEmoji('🎒').setDescription('Lihat koin, energi, level, & barangmu').setValue('tas'),
      new StringSelectMenuOptionBuilder().setLabel('Jual Barang').setEmoji('🏪').setDescription('Kelola isi tas & dagangan di pasar').setValue('jual'),
      new StringSelectMenuOptionBuilder().setLabel('Beli & Cari Barang').setEmoji('🛒').setDescription('Telusuri pasar & beli barang').setValue('beli'),
      new StringSelectMenuOptionBuilder().setLabel('Daily & Misi Harian').setEmoji('📅').setDescription('Klaim absen & hadiah misi harian').setValue('daily'),
      new StringSelectMenuOptionBuilder().setLabel('Leaderboard').setEmoji('🏆').setDescription('Lihat peringkat pemain terkaya').setValue('leaderboard')
    );

  return {
    embeds: [gameEmbed],
    components: [new ActionRowBuilder().addComponents(menuAksi)],
  };
}

module.exports = {
  name: '!setupgame',
  description: 'Memunculkan panel menu interaktif game RPG NusaNiaga',
  buatPanelUtama,
  async execute(message) {
    await message.channel.send(buatPanelUtama(message.client));
  },
};
