// backend/db.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// caminho absoluto do banco
const dbPath = path.join(__dirname, 'occurrences.db');
const db = new sqlite3.Database(dbPath);

// cria tabela se não existir
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS occurrences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo TEXT,
    desc TEXT,
    nome TEXT,
    telefone TEXT,
    lat REAL,
    lng REAL,
    status TEXT DEFAULT 'pendente',
    dataInicio TEXT,
    dataFim TEXT
  )`);
});

module.exports = db;