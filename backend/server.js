// ===============================================
// 🚒 BOMBEIROS - SERVIDOR BACKEND (TESTE LOCAL)
// ===============================================
// Este servidor usa Node.js + Express + SQLite (ou memória)
// para receber e listar ocorrências enviadas pelo site.
// Também permite atualizar o status das ocorrências
// via painel administrativo (admin.html).
// ===============================================
//const multer = require('multer');      // Para lidar com uploads (foto/assinatura)
// ---------------------------
//  Dependências básicas
// ---------------------------
// backend/server.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./db'); // importa o banco

const app = express();
const PORT = process.env.PORT || 3000;

// middlewares
app.use(cors());
app.use(bodyParser.json());
app.use('/', express.static(path.join(__dirname, '../cbmpe-app'))); // serve arquivos estáticos do app

// rota para receber novas ocorrências
app.post('/api/ocorrencias', (req, res) => {
  const { tipo, desc, nome, telefone, lat, lng } = req.body;

  if (!tipo || !lat || !lng) {
    return res.status(400).json({ error: 'Campos obrigatórios ausentes.' });
  }

  const dataInicio = new Date().toISOString().split('T')[0];
  const query = `
    INSERT INTO occurrences (tipo, desc, nome, telefone, lat, lng, status, dataInicio)
    VALUES (?, ?, ?, ?, ?, ?, 'pendente', ?)
  `;
  db.run(query, [tipo, desc, nome, telefone, lat, lng, dataInicio], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao salvar ocorrência.' });
    }
    res.json({ id: this.lastID, message: 'Ocorrência registrada com sucesso!' });
  });
});

// rota para listar todas as ocorrências
app.get('/api/ocorrencias', (req, res) => {
  db.all('SELECT * FROM occurrences ORDER BY id DESC', [], (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao buscar ocorrências.' });
    }
    res.json(rows);
  });
});

// rota para atualizar status
app.put('/api/ocorrencias/:id/status', (req, res) => {
  const { status } = req.body;
  const id = req.params.id;

  db.run('UPDATE occurrences SET status = ? WHERE id = ?', [status, id], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao atualizar status.' });
    }
    res.json({ message: 'Status atualizado com sucesso!' });
  });
});

app.listen(PORT, () => {
  console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
});
