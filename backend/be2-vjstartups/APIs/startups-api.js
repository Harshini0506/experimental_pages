const express = require('express');
const router = express.Router();
const Startup = require('../models/Startup');
const Ideas = require('../models/Ideas');
const upload = require('../middlewares/upload');
const { uploadToCloudinary } = require('../utils/cloudinary');
const jsonDb = require('../utils/jsonDb');

router.use(express.json());

// Helper function to convert absolute file paths to relative URLs (kept for legacy support if needed)
const transformFilePaths = (startup) => {
    return startup;
};

// GET all startups
router.get('/', async (req, res) => {
    try {
        let startups;
        if (process.env.DEMO_MODE === 'true') {
            startups = jsonDb.find('startups');
        } else {
            startups = await Startup.find()
                .populate('createdBy', 'name email')
                .populate('ideaId')
                .sort({ createdAt: -1 });
        }

        // Transform file paths for frontend consumption
        const transformedStartups = startups.map(startup => {
            const startupObj = (startup.toObject ? startup.toObject() : startup);
            return transformFilePaths(startupObj);
        });

        res.json(transformedStartups);
    } catch (error) {
        console.error('Error fetching startups:', error);
        res.status(500).json({ message: 'Error fetching startups', error: error.message });
    }
});

// GET startup by ID
router.get('/:id', async (req, res) => {
    try {
        let startup;
        if (process.env.DEMO_MODE === 'true') {
            startup = jsonDb.findOne('startups', { id: req.params.id }) || jsonDb.findOne('startups', { _id: req.params.id });
        } else {
            startup = await Startup.findById(req.params.id)
                .populate('createdBy', 'name email')
                .populate('ideaId');
        }

        if (!startup) {
            return res.status(404).json({ message: 'Startup not found' });
        }

        if (process.env.DEMO_MODE === 'true') {
            startup.views = (startup.views || 0) + 1;
            jsonDb.updateOne('startups', { id: startup.id }, { views: startup.views });
        } else {
            startup.views += 1;
            await startup.save();
        }

        const startupObj = (startup.toObject ? startup.toObject() : startup);
        const transformedStartup = transformFilePaths(startupObj);

        res.json(transformedStartup);
    } catch (error) {
        console.error('Error fetching startup:', error);
        res.status(500).json({ message: 'Error fetching startup', error: error.message });
    }
});

// POST create new startup with file uploads
router.post('/', upload.fields([
    { name: 'coverImage', maxCount: 1 },
    { name: 'logo', maxCount: 1 },
    { name: 'pitchDeck', maxCount: 1 },
    { name: 'onePager', maxCount: 1 }
]), async (req, res) => {
    try {
        console.log("🚀 POST /startup-api route hit");
        const {
            startupName, tagline, description, founders, stage, fundingStatus,
            fundingAmount, revenue, customers, markets, incorporationStatus, website,
            businessModel, keyFeatures, technologyStack, marketSize, annualGrowthRate,
            targetUsers, supportPrograms, teamSize, milestones, problemStatement,
            solution, targetAudience, competitiveAdvantage, createdBy, ideaId
        } = req.body;

        const files = req.files || {};

        // Helper to upload if file exists
        const uploadFile = async (field, folder) => {
            if (files[field] && files[field][0]) {
                return await uploadToCloudinary(files[field][0].buffer, folder);
            }
            return '';
        };

        const [coverImageUrl, logoUrl, pitchDeckUrl, onePagerUrl] = await Promise.all([
            uploadFile('coverImage', 'startup_covers'),
            uploadFile('logo', 'startup_logos'),
            uploadFile('pitchDeck', 'startup_docs'),
            uploadFile('onePager', 'startup_docs')
        ]);

        const startupData = {
            startupName, tagline, description, founders,
            stage: parseInt(stage) || 1,
            fundingStatus, fundingAmount, revenue, customers, markets,
            incorporationStatus, website,
            coverImage: coverImageUrl,
            logo: logoUrl,
            businessModel,
            keyFeatures: keyFeatures ? JSON.parse(keyFeatures) : [],
            technologyStack: technologyStack ? JSON.parse(technologyStack) : [],
            marketSize, annualGrowthRate, targetUsers,
            supportPrograms: supportPrograms ? JSON.parse(supportPrograms) : [],
            teamSize: teamSize ? parseInt(teamSize) : undefined,
            milestones: milestones ? JSON.parse(milestones) : [],
            pitchDeck: pitchDeckUrl,
            onePager: onePagerUrl,
            problemStatement, solution, targetAudience, competitiveAdvantage,
            createdBy: createdBy || 'anonymous',
            ideaId,
            views: 0,
            upvotes: 0,
            createdAt: new Date()
        };

        let savedStartup;
        if (process.env.DEMO_MODE === 'true') {
            savedStartup = jsonDb.insertOne('startups', startupData);
            if (ideaId) {
                const demoIdea = jsonDb.findOne('ideas', { ideaId });
                if (demoIdea) {
                    jsonDb.updateOne('ideas', { ideaId }, {
                        'startupStatus.hasStartupCreated': true,
                        'startupStatus.evaluatedAt': new Date()
                    });
                }
            }
        } else {
            const startup = new Startup(startupData);
            savedStartup = await startup.save();
            if (ideaId) {
                await Ideas.findOneAndUpdate(
                    { ideaId: ideaId },
                    {
                        'startupStatus.hasStartupCreated': true,
                        'startupStatus.evaluatedAt': new Date()
                    }
                );
            }
        }

        res.status(201).json(savedStartup);
    } catch (error) {
        console.error('Error creating startup:', error);
        res.status(500).json({ message: 'Error creating startup', error: error.message });
    }
});

// PUT update startup
router.put('/:id', upload.fields([
    { name: 'coverImage', maxCount: 1 },
    { name: 'logo', maxCount: 1 },
    { name: 'pitchDeck', maxCount: 1 },
    { name: 'onePager', maxCount: 1 }
]), async (req, res) => {
    try {
        let startup;
        if (process.env.DEMO_MODE === 'true') {
            startup = jsonDb.findOne('startups', { id: req.params.id }) || jsonDb.findOne('startups', { _id: req.params.id });
        } else {
            startup = await Startup.findById(req.params.id);
        }

        if (!startup) {
            return res.status(404).json({ message: 'Startup not found' });
        }

        // Update fields from request body
        const updateData = {};
        Object.keys(req.body).forEach(key => {
            if (['keyFeatures', 'technologyStack', 'supportPrograms', 'milestones'].includes(key)) {
                updateData[key] = JSON.parse(req.body[key]);
            } else if (['stage', 'teamSize'].includes(key)) {
                updateData[key] = parseInt(req.body[key]);
            } else {
                updateData[key] = req.body[key];
            }
        });

        // Handle file uploads
        const files = req.files || {};
        const uploadFile = async (field, folder) => {
            if (files[field] && files[field][0]) {
                return await uploadToCloudinary(files[field][0].buffer, folder);
            }
            return null;
        };

        const [coverImageUrl, logoUrl, pitchDeckUrl, onePagerUrl] = await Promise.all([
            uploadFile('coverImage', 'startup_covers'),
            uploadFile('logo', 'startup_logos'),
            uploadFile('pitchDeck', 'startup_docs'),
            uploadFile('onePager', 'startup_docs')
        ]);

        if (coverImageUrl) updateData.coverImage = coverImageUrl;
        if (logoUrl) updateData.logo = logoUrl;
        if (pitchDeckUrl) updateData.pitchDeck = pitchDeckUrl;
        if (onePagerUrl) updateData.onePager = onePagerUrl;

        let updatedStartup;
        if (process.env.DEMO_MODE === 'true') {
            updatedStartup = jsonDb.updateOne('startups', { id: startup.id }, updateData);
        } else {
            Object.assign(startup, updateData);
            updatedStartup = await startup.save();
            await updatedStartup.populate('createdBy', 'name email');
        }

        res.json(updatedStartup);
    } catch (error) {
        console.error('Error updating startup:', error);
        res.status(500).json({ message: 'Error updating startup', error: error.message });
    }
});

// DELETE startup
router.delete('/:id', async (req, res) => {
    try {
        if (process.env.DEMO_MODE === 'true') {
            jsonDb.deleteOne('startups', { id: req.params.id });
        } else {
            const startup = await Startup.findByIdAndDelete(req.params.id);
            if (!startup) {
                return res.status(404).json({ message: 'Startup not found' });
            }
        }
        res.json({ message: 'Startup deleted successfully' });
    } catch (error) {
        console.error('Error deleting startup:', error);
        res.status(500).json({ message: 'Error deleting startup', error: error.message });
    }
});

// POST upvote startup
router.post('/:id/upvote', async (req, res) => {
    try {
        let upvotes;
        if (process.env.DEMO_MODE === 'true') {
            const startup = jsonDb.findOne('startups', { id: req.params.id }) || jsonDb.findOne('startups', { _id: req.params.id });
            if (!startup) return res.status(404).json({ message: 'Startup not found' });
            upvotes = (startup.upvotes || 0) + 1;
            jsonDb.updateOne('startups', { id: startup.id }, { upvotes });
        } else {
            const startup = await Startup.findById(req.params.id);
            if (!startup) return res.status(404).json({ message: 'Startup not found' });
            startup.upvotes += 1;
            await startup.save();
            upvotes = startup.upvotes;
        }
        res.json({ upvotes });
    } catch (error) {
        console.error('Error upvoting startup:', error);
        res.status(500).json({ message: 'Error upvoting startup', error: error.message });
    }
});

// GET startups by user
router.get('/user/:userId', async (req, res) => {
    try {
        let startups;
        if (process.env.DEMO_MODE === 'true') {
            startups = jsonDb.find('startups', { createdBy: req.params.userId });
        } else {
            startups = await Startup.find({ createdBy: req.params.userId })
                .populate('createdBy', 'name email')
                .sort({ createdAt: -1 });
        }
        res.json(startups);
    } catch (error) {
        console.error('Error fetching user startups:', error);
        res.status(500).json({ message: 'Error fetching user startups', error: error.message });
    }
});

// GET startups by stage
router.get('/stage/:stage', async (req, res) => {
    try {
        const stageNum = parseInt(req.params.stage);
        let startups;
        if (process.env.DEMO_MODE === 'true') {
            startups = jsonDb.find('startups', { stage: stageNum });
        } else {
            startups = await Startup.find({ stage: stageNum })
                .populate('createdBy', 'name email')
                .sort({ createdAt: -1 });
        }
        res.json(startups);
    } catch (error) {
        console.error('Error fetching startups by stage:', error);
        res.status(500).json({ message: 'Error fetching startups by stage', error: error.message });
    }
});

// Download document endpoint (kept as redirect for Cloudinary URLs in demo mode)
router.get('/:id/download/:docType', async (req, res) => {
    try {
        const { id, docType } = req.params;
        let startup;
        if (process.env.DEMO_MODE === 'true') {
            startup = jsonDb.findOne('startups', { id }) || jsonDb.findOne('startups', { _id: id });
        } else {
            startup = await Startup.findById(id);
        }

        if (!startup) return res.status(404).json({ message: 'Startup not found' });

        const fileUrl = startup[docType];
        if (!fileUrl) return res.status(404).json({ message: 'Document not found' });

        if (fileUrl.startsWith('http')) {
            // If it's a Cloudinary URL, just redirect to it
            return res.redirect(fileUrl);
        }

        // Legacy local file handling
        let filePath = fileUrl.startsWith('/home/') ? fileUrl : fileUrl.replace(/^\/uploads\//, './uploads/');
        const fileName = `${startup.startupName}_${docType}.${fileUrl.split('.').pop()}`;
        res.download(filePath, fileName);
    } catch (error) {
        console.error('Error downloading document:', error);
        res.status(500).json({ message: 'Error downloading document', error: error.message });
    }
});

module.exports = router;
