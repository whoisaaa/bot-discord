const db = require('../database');

function tambahExpKarakter(userId, jumlahExp) {
  const pemain = db.prepare('SELECT level, exp FROM pemain WHERE user_id = ?').get(userId);
  if (!pemain) return null;

  let level = pemain.level || 1;
  let exp = (pemain.exp || 0) + jumlahExp;
  let naikLevel = false;
  let totalBonusKoin = 0;

  while (exp >= level * 100) {
    exp -= level * 100;
    level += 1;
    naikLevel = true;
    totalBonusKoin += level * 25;
  }

  db.prepare('UPDATE pemain SET level = ?, exp = ?, koin = koin + ? WHERE user_id = ?')
    .run(level, exp, totalBonusKoin, userId);

  return { level, exp, syaratExp: level * 100, naikLevel, totalBonusKoin };
}

function tambahExpProfesi(userId, profesi, jumlahExp) {
  if (!profesi) return null;

  const row = db
    .prepare('SELECT level, exp FROM level_profesi WHERE user_id = ? AND profesi = ?')
    .get(userId, profesi);

  let level = row ? row.level : 1;
  let exp = (row ? row.exp : 0) + jumlahExp;
  let naikLevel = false;

  while (exp >= level * 100) {
    exp -= level * 100;
    level += 1;
    naikLevel = true;
  }

  db.prepare(`
    INSERT INTO level_profesi (user_id, profesi, level, exp)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, profesi) DO UPDATE SET level = excluded.level, exp = excluded.exp
  `).run(userId, profesi, level, exp);

  return { level, exp, syaratExp: level * 100, naikLevel };
}

module.exports = { tambahExpKarakter, tambahExpProfesi };
