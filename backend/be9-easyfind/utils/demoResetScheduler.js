const cron = require('node-cron');
const seedData = require('../scripts/seedDemoData');

/**
 * Starts the demo reset scheduler
 */
function startDemoResetScheduler() {
    if (process.env.DEMO_MODE !== 'true') return;

    console.log('🔄 Demo Reset Scheduler initialized');

    // Reset weekly (e.g., Sunday at 3 AM)
    // '0 3 * * 0'
    const schedule = cron.schedule('0 3 * * 0', async () => {
        console.log('⏰ Weekly Demo Reset Triggered at:', new Date().toISOString());
        try {
            await seedData();
            console.log('✅ Weekly Demo Reset Completed');
        } catch (err) {
            console.error('❌ Weekly Demo Reset Failed:', err);
        }
    });

    console.log('✅ Demo Reset scheduler started - Running every Sunday at 3 AM');
    return schedule;
}

module.exports = { startDemoResetScheduler };
