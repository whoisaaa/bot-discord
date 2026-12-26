const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync('bot-data.db');

db.exec(`
    CREATE TABLE IF NOT EXISTS catatan(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    isi_catatan TEXT NOT NULL,
    dibuat_pada TEXT DEFAULT (datetime('now', 'localtime'))
    )
    `);

db.exec(`
    CREATE TABLE IF NOT EXISTS verifikasi (
        user_id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        kode_otp TEXT NOT NULL,
        expired_at INTEGER NOT NULL,
        status TEXT DEFAULT 'PENDING'
    )
    `);

module.exports = db;