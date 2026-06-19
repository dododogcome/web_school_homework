const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'db/sqlite.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    return console.error(err.message);
  }
  console.log('Connected to the SQLite database at db/sqlite.db');
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS game_price (
    date TEXT,
    name TEXT,
    price REAL
  )`, (err) => {
    if (err) {
      return console.error(err.message);
    }
    console.log("Table 'game_price' created or already exists.");
  });

  const stmt = db.prepare("INSERT INTO game_price (date, name, price) VALUES (?, ?, ?)");
  const data = [
    ["2025/10", "fc26", 58.38],
    ["2025/11", "fc26", 35.00],
    ["2026/01", "fc26", 31.79],
    ["2026/03", "fc26", 23.22],
    ["2026/05", "fc26", 23.99]
  ];

  data.forEach(row => {
    stmt.run(row, (err) => {
      if (err) {
        // Ignore unique constraint errors to avoid duplicate entries on restart
        if (err.code !== 'SQLITE_CONSTRAINT') {
          return console.error(err.message);
        }
      }
    });
  });

  stmt.finalize((err) => {
    if (err) {
      return console.error(err.message);
    }
    console.log("Data insertion into 'game_price' complete.");
  });
});

// Close the database connection when the process exits
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      return console.error(err.message);
    }
    console.log('Closed the database connection.');
    process.exit(0);
  });
});

module.exports = db;
