// server.js
const express = require('express');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const cors = require('cors');

const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });
const app = express();

// Enable CORS
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:5174',
    'https://hub.vjstartup.com'
  ],
  credentials: true
}));

// Parse JSON bodies
app.use(express.json());

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// app.use(cors({
//   origin: [
//     'http://localhost:3000',
//     'https://hub.vjstartup.com'
//   ],
//   credentials: true // allow cookies if needed
// }));

app.use(express.json());

// Connect to MongoDB (skip if in DEMO_MODE)
if (String(process.env.DEMO_MODE).toLowerCase().trim() === 'true') {
  console.log('🔌 MONGODB SKIPPED: Running in pure JSON-DB mode for isolation.');
} else {
  const dbUri = process.env.MONGO_URI || 'mongodb://localhost:27017/vjstartups_local';
  mongoose.connect(dbUri)
    .then(() => {
      console.log(`✅ MongoDB Connected: ${dbUri.includes('local') ? 'LOCAL TESTING' : 'PRODUCTION'}`);
      console.log(`📡 Database: ${dbUri.split('/').pop().split('?')[0]}`);
    })
    .catch(err => {
      console.error('❌ DB Connection Failed:', err);
      process.exit(1);
    });
}

if (process.env.DEMO_MODE === 'true') {
  console.log('📝 DEMO MODE ACTIVE: Some features might use local db.json for persistence.');
}

// Routes
app.use('/problem-api', require('./APIs/problems-api'));
app.use('/idea-api', require('./APIs/ideas-api'));
app.use('/questionnaire-api', require('./APIs/questionnaire-api'));
app.use('/startup-api', require('./APIs/startups-api'));
app.use('/auth', require('./APIs/auth-api'));
app.use('/emails-api', require('./APIs/emails-api')); // Add simulated emails API

// Weekly Demo Reset (Sunday at Midnight)
if (process.env.DEMO_MODE === 'true') {
  const cron = require('node-cron');
  const { exec } = require('child_process');
  const path = require('path');

  cron.schedule('0 0 * * 0', () => {
    console.log('🔄 Weekly Reset: Starting Demo Data Re-seed...');
    const seedScriptPath = path.join(__dirname, 'scripts/seed-demo.js');
    exec(`node ${seedScriptPath}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Weekly Reset Failed: ${error.message}`);
        return;
      }
      if (stderr) {
        console.error(`⚠️ Weekly Reset Stderr: ${stderr}`);
        return;
      }
      console.log(`✅ Weekly Reset Completed: ${stdout}`);
    });
  });
  console.log('⏰ Demo Weekly Reset Task Scheduled (Sundays at Midnight)');
}

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));