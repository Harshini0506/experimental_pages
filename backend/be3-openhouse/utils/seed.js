const { writeDb } = require('../models/jsonDb');
const { demoProjects, demoComments, demoVotes } = require('./demoData');

const seed = async () => {
    console.log("🌱 Starting Demo Seeding (JSON)...");

    try {
        const db = {
            projects: demoProjects.map((p, index) => ({
                id: index + 1,
                ...p,
                comments_count: 0,
                votes_count: 0,
                created_at: new Date().toISOString()
            })),
            comments: demoComments.map((c, index) => ({
                id: index + 1,
                ...c,
                created_at: new Date().toISOString()
            })),
            votes: demoVotes.map((v, index) => ({
                id: index + 1,
                ...v,
                created_at: new Date().toISOString()
            }))
        };

        writeDb(db);
        console.log("✅ Demo Seeding Completed Successfully.");
        return Promise.resolve();
    } catch (err) {
        console.error("❌ Error during JSON seeding:", err);
        return Promise.reject(err);
    }
};

if (require.main === module) {
    seed().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = seed;
