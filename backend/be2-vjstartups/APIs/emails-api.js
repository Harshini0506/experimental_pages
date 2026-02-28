const express = require('express');
const router = express.Router();
const Email = require('../models/Email');
const jsonDb = require('../utils/jsonDb');

// Log a simulated email
router.post('/log', async (req, res) => {
    try {
        const { to, subject, body, type, metadata } = req.body;

        const emailData = {
            to,
            subject,
            body,
            type,
            metadata,
            sentAt: new Date()
        };

        if (process.env.DEMO_MODE === 'true') {
            jsonDb.insertOne('emails', emailData);
        } else {
            const email = new Email(emailData);
            await email.save();
        }

        console.log(`📧 [Simulated Email] To: ${to} | Subject: ${subject}`);
        res.status(201).json({ success: true, message: 'Simulated email logged successfully' });
    } catch (error) {
        console.error('Error logging simulated email:', error);
        res.status(500).json({ success: false, message: 'Error logging simulated email' });
    }
});

// GET all simulated emails (for admin view if needed)
router.get('/', async (req, res) => {
    try {
        let emails;
        if (process.env.DEMO_MODE === 'true') {
            emails = jsonDb.find('emails');
        } else {
            emails = await Email.find().sort({ sentAt: -1 });
        }
        res.json(emails);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching emails' });
    }
});

module.exports = router;
