const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const router = express.Router();

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Demo Users
const demoUsers = [
  { id: 'd1', name: 'Student One', email: 'student1.demo@vjstartup.com', role: 'student1', picture: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?auto=format&fit=crop&q=80&w=400&h=400' },
  { id: 'd2', name: 'Student Two', email: 'student2.demo@vjstartup.com', role: 'student 2', picture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=400&h=400' }
];

router.get('/demo-users', (req, res) => {
  if (process.env.DEMO_MODE !== 'true') return res.status(403).json({ message: 'Demo mode not enabled' });
  res.json(demoUsers);
});

router.post('/demo-login', (req, res) => {
  if (process.env.DEMO_MODE !== 'true') return res.status(403).json({ message: 'Demo mode not enabled' });
  const { email } = req.body;
  const user = demoUsers.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: 'Demo user not found' });

  res.json({ success: true, user });
});

router.get('/check-auth', (req, res) => {
  res.json({ logged_in: false });
});

router.post('/google', async (req, res) => {
  if (process.env.DEMO_MODE === 'true') {
    return res.status(403).json({ success: false, message: 'Google login disabled in Demo Mode' });
  }
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ success: false, message: 'Token is required' });
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    const user = {
      name: payload.name,
      email: payload.email,
      picture: payload.picture,
    };

    return res.json({ success: true, user });
  } catch (err) {
    console.error('Google login error:', err);
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
});

module.exports = router;
