import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import { fileURLToPath } from 'url';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';

import sqlite3 from 'sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// ... existing code ...
var app = express();

const dbPath = path.join(__dirname, 'db', 'sqlite.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    return console.error('Error opening database:', err.message);
  }
  console.log('Connected to the SQLite database from app.js.');
});

console.log('Using DB file:', dbPath);
db.all("SELECT name FROM sqlite_master WHERE type='table'", (e, tables) => {
  if (e) return console.error('List tables error:', e.message);
  console.log('Existing tables at startup:', tables.map(t => t.name));
});

// Ensure `game_price` table exists and seed data if empty
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS game_price (
    date TEXT,
    name TEXT,
    price REAL
  )`, (err) => {
    if (err) console.error('Error creating table:', err.message);
  });

  db.get('SELECT COUNT(*) AS cnt FROM game_price', (err, row) => {
    if (err) {
      console.error('Count check error:', err.message);
      return;
    }
    const count = row && row.cnt ? row.cnt : 0;
    if (count === 0) {
      const stmt = db.prepare('INSERT INTO game_price (date, name, price) VALUES (?, ?, ?)');
      const data = [
        ["2025/10", "fc26", 58.38],
        ["2025/11", "fc26", 35.00],
        ["2026/01", "fc26", 31.79],
        ["2026/03", "fc26", 23.22],
        ["2026/05", "fc26", 23.99]
      ];
      data.forEach((r) => stmt.run(r, (e) => { if (e) console.error('Insert error:', e.message); }));
      stmt.finalize((e) => { if (e) console.error('Finalize error:', e.message); else console.log('Seeded game_price table.'); });
    }
  });
});

// Make db accessible to our router
app.use((req, res, next) => {
  req.db = db;
  next();
});

app.use(logger('dev'));
app.use(express.json());
// ... existing code ...

app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/quotes', (req, res) => {
  const database = req.db || db;
  database.all('SELECT date, name, price FROM game_price', [], (err, rows) => {
    if (err) {
      console.error('DB query error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    return res.json(rows);
  });
});

app.get('/api/data', (req, res) => {
  const database = req.db || db;
  database.all('SELECT date, name, price FROM game_price', [], (err, rows) => {
    if (err) {
      console.error('DB query error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    return res.json(rows);
  });
});

// Provide /data/quotes for client-side consumption
app.get('/data/quotes', (req, res) => {
  const database = req.db || db;
  database.all('SELECT date, name, price FROM game_price', [], (err, rows) => {
    if (err) {
      console.error('DB query error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    return res.json(rows);
  });
});

app.post('/data', (req, res) => {
  const database = req.db || db;
  const { date } = req.body || {};
  if (!date) {
    return res.status(400).json({ error: 'Missing required field: date' });
  }
  database.all('SELECT date, name, price FROM game_price WHERE date = ?', [date], (err, rows) => {
    if (err) {
      console.error('DB query error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    return res.json(rows);
  });
});

app.post('/data/insert', (req, res) => {
  const database = req.db || db;
  const { date, name, price } = req.body || {};
  if (!date || !name || price === undefined) {
    res.status(400).type('text').send('Missing required fields: date, name, price');
    return;
  }
  database.run('INSERT INTO game_price (date, name, price) VALUES (?, ?, ?)', [date, name, price], function(err) {
    if (err) {
      console.error('Insert error:', err.message);
      res.status(500).type('text').send('Insert failed: ' + err.message);
      return;
    }
    res.type('text').send('Insert successful');
  });
});

app.use('/', indexRouter);
app.use('/users', usersRouter);

export default app;
