const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const app = express();
// const PORT = 6105;
const PORT = 6106;

app.use(cors({
  origin: 'http://localhost:3105',
  credentials: true
}));
app.use(express.json());

// const demoUsers = [
//   { name: "Student User", role: "student", email: "student@vjti.ac.in", avatar: "https://api.dicebear.com/7.x/avataaars-neutral/svg?seed=Felix&backgroundColor=ffffff" },
//   { name: "Faculty User", role: "faculty", email: "faculty@vjti.ac.in", avatar: "https://api.dicebear.com/7.x/avataaars-neutral/svg?seed=Aneka&backgroundColor=ffffff" },
//   { name: "Admin User", role: "admin", email: "admin@vjti.ac.in", avatar: "https://api.dicebear.com/7.x/avataaars-neutral/svg?seed=Admin&backgroundColor=ffffff" }
// ];


const demoUsers = [
  { name: "Student User", role: "student", email: "student@vjti.ac.in" },
  { name: "Faculty User", role: "faculty", email: "faculty@vjti.ac.in" },
  { name: "Admin User", role: "admin", email: "admin@vjti.ac.in" }
];

// Connect to SQLite database
const isDemoMode = process.env.DEMO_MODE === 'true';
const dbFile = './demo-database.db';

const db = new sqlite3.Database(dbFile, (err) => {
  if (err) return console.error("❌ Failed to connect:", err.message);
});

// Create users table
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mail TEXT,
    branch TEXT,
    year TEXT,
    contact TEXT
  )
`, (err) => {
  if (err) console.error("❌ Error creating users table:", err.message);
  else console.log("✅ Users table ready.");
});

// Create datacheck table
db.run(`
  CREATE TABLE IF NOT EXISTS datacheck (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mail TEXT,
    branch TEXT,
    year TEXT,
    dateReceived TEXT,
    platform TEXT,
    sender TEXT,
    contact TEXT,
    category TEXT,
    flags TEXT,
    responded TEXT,
    personalDetails TEXT,
    genuineRating TEXT,
    message TEXT,
    status TEXT
  )
`, (err) => {
  if (err) console.error("❌ Error creating datacheck table:", err.message);
  else console.log("✅ Datacheck table ready.");
});

// Insert complaint data
app.post('/api/user-check-data', (req, res) => {
  const {
    mail, branch, year, dateReceived,
    platform, sender, contact, category,
    flags, responded, personalDetails,
    genuineRating, message
  } = req.body;

  const flagsString = JSON.stringify(flags);

  const sql = `
    INSERT INTO datacheck (
      mail, branch, year, dateReceived,
      platform, sender, contact, category,
      flags, responded, personalDetails, genuineRating, message, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const params = [
    mail, branch, year, dateReceived,
    platform, sender, contact, category,
    flagsString, responded, personalDetails, genuineRating, message, 'null'
  ];

  db.run(sql, params, function (err) {
    if (err) {
      console.error("❌ DB Insert Error:", err.message);
      return res.status(500).send(err.message);
    }
    console.log("✅ Data inserted, ID:", this.lastID);
    res.json({ success: true, id: this.lastID });
  });
});

// Get all datacheck entries
app.get('/api/datas', (req, res) => {
  db.all('SELECT * FROM datacheck', (err, rows) => {
    if (err) return res.status(500).send(err.message);
    res.json(rows);
  });
});

// Get all users
app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users', (err, rows) => {
    if (err) return res.status(500).send(err.message);
    res.json(rows);
  });
});

// Add user
app.post('/api/users', (req, res) => {
  const { mail, branch, year, contact } = req.body;

  const sql = `
    INSERT INTO users (mail, branch, year, contact)
    VALUES (?, ?, ?, ?)
  `;

  db.run(sql, [mail, branch, year, contact], function (err) {
    if (err) return res.status(500).send(err.message);
    res.json({ success: true, id: this.lastID });
  });
});

// Demo Auth Endpoints
app.get('/api/demo/users', (req, res) => {
  res.json(demoUsers);
});

app.post('/api/demo-login', (req, res) => {
  const { email } = req.body;
  const user = demoUsers.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: 'Demo user not found' });
  res.json({ success: true, user });
});

app.get('/check-auth', (req, res) => {
  // In demo mode, we'll let the frontend handle the "session" via localStorage/cookies
  // This endpoint can return a default or reflect what the frontend thinks
  res.json({ logged_in: false });
});

app.post('/api/demo/reset', (req, res) => {
  // Simple reset logic: clear datacheck table
  db.run('DELETE FROM datacheck', (err) => {
    if (err) return res.status(500).json({ error: err.message });
    console.log("✅ Demo database reset.");
    res.json({ success: true, message: 'Database reset successfully' });
  });
});

// Update status
app.put('/api/update-status/:id', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const sql = `UPDATE datacheck SET status = ? WHERE id = ?`;
  db.run(sql, [status, id], function (err) {
    if (err) {
      console.error("❌ Error updating status:", err.message);
      return res.status(500).send(err.message);
    }
    console.log(`✅ Status updated for ID ${id} to ${status}`);
    res.json({ success: true });
  });
});

// Start server
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "wall-be",
    demo_mode: isDemoMode,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
