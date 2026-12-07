require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const JWT_SECRET = process.env.JWT_SECRET;

if (!process.env.DATABASE_URL || !JWT_SECRET) {
  console.error('Erro: variáveis de ambiente obrigatórias ausentes.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function inicializarBanco() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id SERIAL PRIMARY KEY,
      nome VARCHAR(100) NOT NULL,
      email VARCHAR(120) UNIQUE NOT NULL,
      senha_hash TEXT NOT NULL,
      cargo VARCHAR(50) DEFAULT 'cozinheiro',
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS rotinas_cozinha (
      id SERIAL PRIMARY KEY,
      titulo VARCHAR(120) NOT NULL,
      descricao TEXT,
      status VARCHAR(30) DEFAULT 'pendente',
      responsavel_id INTEGER REFERENCES usuarios(id),
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function autenticarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ erro: 'Acesso negado. Token não fornecido.' });

  jwt.verify(token, JWT_SECRET, (err, usuario) => {
    if (err) return res.status(403).json({ erro: 'Token inválido ou expirado.' });
    req.usuario = usuario;
    next();
  });
}

app.get('/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok', ambiente: NODE_ENV });
  } catch (err) {
    next(err);
  }
});

app.post('/auth/registrar', async (req, res, next) => {
  try {
    const { nome, email, senha, cargo } = req.body;
    if (!nome || !email || !senha) {
      return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios.' });
    }
    const senhaHash = await bcrypt.hash(senha, 10);
    const resultado = await pool.query(
      'INSERT INTO usuarios (nome, email, senha_hash, cargo) VALUES ($1, $2, $3, $4) RETURNING id, nome, email, cargo',
      [nome, email, senhaHash, cargo || 'cozinheiro']
    );
    res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso.', usuario: resultado.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ erro: 'E-mail já cadastrado.' });
    next(err);
  }
});

app.post('/auth/login', async (req, res, next) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });

    const resultado = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
    const usuario = resultado.rows[0];
    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
      return res.status(401).json({ erro: 'Credenciais inválidas.' });
    }

    const token = jwt.sign({ id: usuario.id, email: usuario.email, cargo: usuario.cargo }, JWT_SECRET, { expiresIn: '8h' });
    res.status(200).json({ mensagem: 'Autenticado com sucesso.', token });
  } catch (err) {
    next(err);
  }
});

app.get('/rotinas', autenticarToken, async (req, res, next) => {
  try {
    const resultado = await pool.query('SELECT * FROM rotinas_cozinha ORDER BY id DESC');
    res.status(200).json(resultado.rows);
  } catch (err) {
    next(err);
  }
});

app.post('/rotinas', autenticarToken, async (req, res, next) => {
  try {
    const { titulo, descricao, status } = req.body;
    if (!titulo) return res.status(400).json({ erro: 'O título da rotina é obrigatório.' });

    const resultado = await pool.query(
      'INSERT INTO rotinas_cozinha (titulo, descricao, status, responsavel_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [titulo, descricao || '', status || 'pendente', req.usuario.id]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (err) {
    next(err);
  }
});

app.use((err, req, res, next) => {
  console.error(`[ERRO] ${req.method} ${req.path}`);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

inicializarBanco()
  .then(() => {
    app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT} (${NODE_ENV})`));
  })
  .catch((err) => {
    console.error('Falha ao iniciar banco:', err.message);
    process.exit(1);
  });
        
