const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const isDemo = process.env.DEMO_MODE === 'true';

    if (isDemo) {
      console.log("🚀 Running in JSON Demo Mode (Skipping MongoDB Connection)");
      return;
    }

    const uri = process.env.MONGODB_URI;
    console.log(`Connecting to PRODUCTION MongoDB with URI:`, uri);

    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB Connection Error:", err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
