const { handleKarakter } = require('../rpg/karakter');
const { handleAktivitas } = require('../rpg/aktivitas');
const { handlePasar } = require('../rpg/pasar');

async function handleRpgInteraction(interaction) {
  const pilihan = interaction.isStringSelectMenu() && interaction.customId === 'rpg_menu_utama'
    ? interaction.values[0]
    : null;

  // 1. Rute Karakter (daftar, pilihjob, tas, leaderboard)
  if (['daftar', 'pilihjob', 'tas', 'leaderboard'].includes(pilihan) || interaction.customId === 'rpg_menu_pilih_profesi') {
    return await handleKarakter(interaction, pilihan);
  }

    // 2. Rute Aktivitas (kerja, craft, energi, daily)
  if (
    ['kerja', 'craft', 'energi', 'daily'].includes(pilihan) ||
    [
      'btn_rpg_makan_daging',
      'btn_rpg_istirahat',
      'btn_rpg_klaim_daily',
      'btn_rpg_klaim_semua_misi',
    ].includes(interaction.customId)
  ) {
    return await handleAktivitas(interaction, pilihan);
  }

    // 2. Rute Aktivitas (kerja, craft, energi)
  if (
    ['kerja', 'craft', 'energi'].includes(pilihan) ||
    ['btn_rpg_makan_daging', 'btn_rpg_istirahat'].includes(interaction.customId)
  ) {
    return await handleAktivitas(interaction, pilihan);
  }


  // 3. Rute Pasar (jual, beli, dan semua interaksi jual/tarik/beli/filter)
  if (
    ['jual', 'beli'].includes(pilihan) ||
    ['rpg_select_jual', 'rpg_select_tarik', 'rpg_select_beli', 'rpg_select_filter_pasar'].includes(interaction.customId) ||
    (interaction.customId && interaction.customId.startsWith('modal_rpg_jual:'))
  ) {
    return await handlePasar(interaction, pilihan);
  }
}

module.exports = { handleRpgInteraction };
