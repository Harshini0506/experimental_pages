const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
    to: {
        type: String,
        required: true
    },
    subject: {
        type: String,
        required: true
    },
    body: {
        type: String,
        required: true
    },
    type: {
        type: String, // e.g., 'idea_submission', 'stage_transition', 'startup_creation'
        required: true
    },
    sentAt: {
        type: Date,
        default: Date.now
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed
    }
});

module.exports = mongoose.model('Email', emailSchema);
