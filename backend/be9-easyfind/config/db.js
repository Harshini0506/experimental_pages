const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const isDemo = process.env.DEMO_MODE === 'true';
    const uri = isDemo ? (process.env.MONGODB_DEMO_URI || "mongodb://127.0.0.1:27017/easyfind-demo") : process.env.MONGODB_URI;

    console.log(`Connecting to ${isDemo ? 'DEMO' : 'PRODUCTION'} MongoDB with URI:`, uri);

    if (!uri) {
      throw new Error("MONGODB_URI is not defined");
    }

    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB Connection Error:", err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
