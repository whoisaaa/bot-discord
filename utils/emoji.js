const { EmbedBuilder } = require('discord.js');

const temaWarna = {
  emas: 0xd4af37,
  marun: 0x8b1e1e,
};

const emojiItem = {
  // Bahan Baku
  Besi: '<:besi:1588643166754439208>',
  Kayu: '<:Kayu:1588645778916773908>',
  'Tali Serat': '<:TaliSerat:1588645792774619136>',
  Kulit: '<:Kulit:1588648709124788244>',
  Daging: '<:Daging:1588645786240159855>',

  // Peralatan Tier 1
  'Beliung Kayu': '<:BeliungKayu:1588645788588974172>',
  'Kapak Batu': '<:KapakBatu:1588645776601649232>',
  'Sabit Kayu': '<:SabitKayu:1588645781458391082>',
  'Ember Kayu': '<:Emberkayu:1588645784004329512>',
  'Busur Kayu': '<:BusurKayu:1588645774240124958>',

  // Peralatan Tier 2 (Besi)
  'Beliung Besi': '<:BelingBesi:1588645766031740978>',
  'Kapak Besi': '<:KapakBesi:1588647426783182888>',
  'Cangkul Besi': '<:CangkulBesi:1588645769689305179>',
  'Gunting Ternak Besi': '<:GuntingTernakBesi:1588645758800760882>',
  'Busur Komposit': '<:BusurKomposit:1588645760960954532>',
  'Pisau Kulit Besi': '<:PisauKulitBesi:1588645763565752391>',
};

const emojiProfesi = {
  penambang: '<:Penambang:1588657387420778757>',
  penebang: '<:PenebangKayu:1588657377652248637>',
  petani: '<:Petani:1588657382529966130>',
  peternak: '<:Peternak:1588657385021382696>',
  pemburu: '<:Pemburu:1588657375311564910>',
  penempa: '<:Penempa:1588657380114042932>',
};

function formatItem(namaItem) {
  const ikon = emojiItem[namaItem];
  return ikon ? `${ikon} ${namaItem}` : namaItem;
}

function formatProfesi(kodeProfesi) {
  if (!kodeProfesi) return 'Belum memilih';
  const namaMap = {
    penambang: 'Penambang',
    penebang: 'Penebang Kayu',
    petani: 'Petani',
    peternak: 'Peternak',
    pemburu: 'Pemburu',
    penempa: 'Penempa',
  };
  const ikon = emojiProfesi[kodeProfesi] || '';
  const nama = namaMap[kodeProfesi] || kodeProfesi;
  return `${ikon} ${nama}`.trim();
}

function kartuBelumDaftar() {
  const embed = new EmbedBuilder()
    .setColor(temaWarna.marun)
    .setTitle('Akun Belum Terdaftar')
    .setDescription(
      'Kamu belum terdaftar di dunia **NusaNiaga**.\n\n' +
        '> Pilih **Daftar Karakter** pada menu utama untuk memulai petualanganmu.'
    );
  return { content: null, embeds: [embed], components: [] };
}

module.exports = {
  temaWarna,
  emojiItem,
  emojiProfesi,
  formatItem,
  formatProfesi,
  kartuBelumDaftar,
};
