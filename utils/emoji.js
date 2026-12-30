const { EmbedBuilder } = require('discord.js');

const temaWarna = {
  emas: 0xd4af37,   // Warna utama logo (Profil, Menu Utama, Leaderboard, Misi)
  marun: 0x8b1e1e,  // Warna aksen logo (Pasar, Jual-Beli, Energi, Aktivitas)
};

const emojiItem = {
  Besi: '⛓️',
  Kayu: '🪵',
  'Tali Serat': '🧶',
  Kulit: '🧥',
  Daging: '🥩',
};

const emojiProfesi = {
  penambang: '⛏️',
  penebang: '🪓',
  petani: '🌾',
  peternak: '🐄',
  pemburu: '🏹',
};

// Fungsi untuk menampilkan nama item lengkap dengan emojinya (contoh: "⛓️ Besi")
// Menampilkan nama item bersih tanpa emoji (contoh: "Besi")
function formatItem(namaItem) {
  return namaItem;
}

// Menampilkan nama profesi bersih dengan huruf awal kapital (contoh: "Peternak")
function formatProfesi(namaProfesi) {
  if (!namaProfesi) return 'Belum memilih';
  return namaProfesi.charAt(0).toUpperCase() + namaProfesi.slice(1);
}


function kartuBelumDaftar() {
  const embed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle('Karakter Belum Terdaftar')
    .setDescription(
      'Kamu belum memiliki akun petualang di **NusaNiaga**.\n\n' +
        '> Pilih **Daftar Karakter** pada menu utama untuk membuat akun dengan modal **100 Koin** & **100 Energi**.'
    );

  return { content: null, embeds: [embed], components: [] };
}

module.exports = { temaWarna, emojiItem, emojiProfesi, formatItem, formatProfesi, kartuBelumDaftar };