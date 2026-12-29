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
function formatItem(namaItem) {
  const ikon = emojiItem[namaItem] || '📦';
  return `${ikon} ${namaItem}`;
}

// Fungsi untuk menampilkan profesi dengan emojinya (contoh: "⛏️ Penambang")
function formatProfesi(namaProfesi) {
  if (!namaProfesi) return '❓ Belum memilih';
  const ikon = emojiProfesi[namaProfesi.toLowerCase()] || '👤';
  const namaKapital = namaProfesi.charAt(0).toUpperCase() + namaProfesi.slice(1);
  return `${ikon} ${namaKapital}`;
}

module.exports = { emojiItem, emojiProfesi, formatItem, formatProfesi };
