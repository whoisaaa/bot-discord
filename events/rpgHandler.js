const { buatPanelUtama } = require('../commands/setupgame');
const { handleKarakter } = require('../rpg/karakter');
const { handleAktivitas } = require('../rpg/aktivitas');
const { handlePasar } = require('../rpg/pasar');

async function handleRpgInteraction(interaction) {
  const pilihan =
    interaction.isStringSelectMenu() && interaction.customId === 'rpg_menu_utama'
      ? interaction.values[0]
      : null;

  // Reset pilihan dropdown pada panel utama agar opsi yang sama bisa dipilih ulang kapan saja
  if (pilihan && interaction.message) {
    interaction.message.edit(buatPanelUtama(interaction.client)).catch(() => {});
  }

  // 1. Rute Karakter
  if (
    ['daftar', 'pilihjob', 'tas', 'leaderboard'].includes(pilihan) ||
    ['rpg_menu_pilih_profesi', 'rpg_tas_toggle_alat', 'rpg_tas_hapus_item'].includes(interaction.customId) ||
    (interaction.customId && interaction.customId.startsWith('modal_rpg_buang_bahan:'))
  ) {
    return await handleKarakter(interaction, pilihan);
  }

  // 2. Rute Aktivitas
  if (
    ['kerja', 'craft', 'energi', 'daily'].includes(pilihan) ||
    [
      'btn_rpg_kerja_lagi',
      'btn_rpg_mulai_kerja',
      'btn_rpg_makan_daging',
      'btn_rpg_istirahat',
      'btn_rpg_klaim_daily',
      'btn_rpg_klaim_semua_misi',
    ].includes(interaction.customId) ||
    ['rpg_select_tempa', 'rpg_kerja_pilih_alat'].includes(interaction.customId)
  ) {
    return await handleAktivitas(interaction, pilihan);
  }

  // 3. Rute Pasar
  if (
    ['jual', 'beli'].includes(pilihan) ||
    ['rpg_select_jual', 'rpg_select_tarik', 'rpg_pasar_kategori'].includes(interaction.customId) ||
    (interaction.customId &&
      (interaction.customId.startsWith('modal_rpg_jual:') ||
        interaction.customId.startsWith('modal_rpg_jual_alat:') ||
        interaction.customId.startsWith('rpg_select_beli:') ||
        interaction.customId.startsWith('btn_rpg_pasar_page:')))
  ) {
    return await handlePasar(interaction, pilihan);
  }
}

module.exports = { handleRpgInteraction };
