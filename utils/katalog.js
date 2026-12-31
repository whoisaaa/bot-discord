// Pusat Katalog Item, Peralatan Bertingkat (Durability), & Syarat Profesi
const katalogItem = {
  // 1. Bahan Mentah (Hasil Kerja)
  Besi: { kategori: 'Bahan Baku', tipe: 'bahan' },
  Kayu: { kategori: 'Bahan Baku', tipe: 'bahan' },
  'Tali Serat': { kategori: 'Bahan Baku', tipe: 'bahan' },
  Kulit: { kategori: 'Bahan Baku', tipe: 'bahan' },
  Daging: { kategori: 'Bahan Baku', tipe: 'bahan' },

  // 2. Peralatan Tingkat Dasar (Bisa dirakit sendiri oleh profesi terkait)
  'Beliung Kayu': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 1,
    khususPenempa: false,
    maxDurability: 15,
    bonusHasil: [3, 4], // Menghasilkan 3-4 item saat kerja
    resep: [
      { item: 'Kayu', jumlah: 2 },
      { item: 'Tali Serat', jumlah: 1 },
    ],
  },
  'Kapak Batu': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 1,
    khususPenempa: false,
    maxDurability: 15,
    bonusHasil: [3, 4],
    resep: [
      { item: 'Kayu', jumlah: 2 },
      { item: 'Tali Serat', jumlah: 1 },
    ],
  },
  'Sabit Kayu': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 1,
    khususPenempa: false,
    maxDurability: 15,
    bonusHasil: [3, 4],
    resep: [
      { item: 'Kayu', jumlah: 2 },
      { item: 'Tali Serat', jumlah: 1 },
    ],
  },
  'Ember Kayu': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 1,
    khususPenempa: false,
    maxDurability: 15,
    bonusHasil: [3, 4],
    resep: [
      { item: 'Kayu', jumlah: 3 },
      { item: 'Tali Serat', jumlah: 1 },
    ],
  },
  'Busur Kayu': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 1,
    khususPenempa: false,
    maxDurability: 15,
    bonusHasil: [3, 4],
    resep: [
      { item: 'Kayu', jumlah: 2 },
      { item: 'Tali Serat', jumlah: 2 },
    ],
  },

  // 3. Peralatan Tingkat Besi (HANYA bisa ditempa oleh Profesi PENEMPA!)
  'Beliung Besi': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 2,
    khususPenempa: true,
    maxDurability: 35,
    bonusHasil: [4, 6],
    resep: [
      { item: 'Besi', jumlah: 3 },
      { item: 'Kayu', jumlah: 2 },
    ],
  },
  'Kapak Besi': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 2,
    khususPenempa: true,
    maxDurability: 35,
    bonusHasil: [4, 6],
    resep: [
      { item: 'Besi', jumlah: 3 },
      { item: 'Kayu', jumlah: 2 },
      { item: 'Tali Serat', jumlah: 1 },
    ],
  },
  'Cangkul Besi': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 2,
    khususPenempa: true,
    maxDurability: 35,
    bonusHasil: [4, 6],
    resep: [
      { item: 'Besi', jumlah: 3 },
      { item: 'Kayu', jumlah: 2 },
    ],
  },
  'Gunting Ternak Besi': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 2,
    khususPenempa: true,
    maxDurability: 35,
    bonusHasil: [4, 6],
    resep: [
      { item: 'Besi', jumlah: 3 },
      { item: 'Kulit', jumlah: 2 },
    ],
  },
  'Busur Komposit': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 2,
    khususPenempa: true,
    maxDurability: 35,
    bonusHasil: [4, 6],
    resep: [
      { item: 'Besi', jumlah: 2 },
      { item: 'Kayu', jumlah: 2 },
      { item: 'Kulit', jumlah: 2 },
      { item: 'Tali Serat', jumlah: 2 },
    ],
  },
  'Pisau Kulit Besi': {
    kategori: 'Peralatan',
    tipe: 'alat',
    tier: 2,
    khususPenempa: true,
    maxDurability: 35,
    bonusHasil: [1, 2], // Alat ke-2 tambahan untuk Pemburu!
    resep: [
      { item: 'Besi', jumlah: 2 },
      { item: 'Kayu', jumlah: 1 },
      { item: 'Kulit', jumlah: 1 },
    ],
  },
};

// Konfigurasi 6 Profesi & Daftar Alat yang Bisa Dipakai (Mendukung >1 Alat!)
const konfigurasiProfesi = {
  penambang: {
    nama: 'Penambang',
    hasilKerja: 'Besi',
    alatDiizinkan: ['Beliung Kayu', 'Beliung Besi'],
    alatDasar: 'Beliung Kayu',
  },
  penebang: {
    nama: 'Penebang Kayu',
    hasilKerja: 'Kayu',
    alatDiizinkan: ['Kapak Batu', 'Kapak Besi'],
    alatDasar: 'Kapak Batu',
  },
  petani: {
    nama: 'Petani',
    hasilKerja: 'Tali Serat',
    alatDiizinkan: ['Sabit Kayu', 'Cangkul Besi'],
    alatDasar: 'Sabit Kayu',
  },
  peternak: {
    nama: 'Peternak',
    hasilKerja: 'Kulit',
    alatDiizinkan: ['Ember Kayu', 'Gunting Ternak Besi'],
    alatDasar: 'Ember Kayu',
  },
  pemburu: {
    nama: 'Pemburu',
    hasilKerja: 'Daging',
    // Pemburu bisa memakai 2 slot alat sekaligus (Busur + Pisau Kulit Besi)!
    alatDiizinkan: ['Busur Kayu', 'Busur Komposit', 'Pisau Kulit Besi'],
    alatDasar: 'Busur Kayu',
  },
  penempa: {
    nama: 'Penempa',
    hasilKerja: null, // Penempa fokus menempa peralatan besi & menjualnya di pasar!
    alatDiizinkan: [],
    alatDasar: null,
  },
};

module.exports = { katalogItem, konfigurasiProfesi };
