const cron = require("node-cron");
const { seedDemoData } = require("../utils/demoSeed");

const setupDemoReset = (db) => {
    if (process.env.DEMO_MODE !== "true") return;

    // Run every Sunday at midnight
    cron.schedule("0 0 * * 0", async () => {
        console.log("⏰ Weekly Demo Reset Triggered...");
        try {
            await seedDemoData(db);
            console.log("✅ Weekly Demo Reset Completed.");
        } catch (err) {
            console.error("❌ Weekly Demo Reset Failed:", err);
        }
    });

    console.log("📌 Weekly Demo Reset Scheduled: Every Sunday at midnight");
};

module.exports = setupDemoReset;
