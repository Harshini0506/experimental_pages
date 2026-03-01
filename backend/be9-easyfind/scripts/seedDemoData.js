require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Admin = require('../models/Admin');
const FoundItem = require('../models/FoundItem');
const LostItem = require('../models/LostItem');

const DEMO_URI = process.env.MONGODB_DEMO_URI || 'mongodb://127.0.0.1:27017/easyfind-demo';

const seedData = async (shouldExit = true) => {
    try {
        const isDemo = process.env.DEMO_MODE === 'true';

        if (isDemo) {
            console.log("🚀 Resetting JSON Database...");
            const jsonDb = require('../utils/jsonDb');
            jsonDb.reset();
            console.log("✅ JSON Database Reset Successfully!");
            if (shouldExit) process.exit(0);
            return;
        }

        // Only connect if not already connected
        if (mongoose.connection.readyState === 0) {
            console.log(`🌱 Connecting to Demo DB: ${DEMO_URI}`);
            await mongoose.connect(DEMO_URI, {
                useNewUrlParser: true,
                useUnifiedTopology: true,
            });
        }

        console.log("🧹 Clearing existing demo data...");
        await User.deleteMany({});
        await Admin.deleteMany({});
        await FoundItem.deleteMany({});
        await LostItem.deleteMany({});

        console.log("👤 Creating Demo Users...");

        await User.create({
            name: "Demo Student",
            email: "student.demo@vnrvjiet.in",
            role: "user",
            hasPassword: false
        });

        await User.create({
            name: "Demo Security",
            email: "security.demo@vnrvjiet.in",
            role: "security-office",
            hasPassword: false
        });

        await Admin.create({
            username: "admin.demo",
            email: "admin.demo@vnrvjiet.in",
            password: "demo_password_hash_placeholder"
        });

        console.log("📦 Creating Demo Items...");

        const foundItems = [
            {
                code: "FI-1001",
                itemName: "Blue Dell Laptop",
                category: "Electronics",
                description: "Dell Inspiron 15, Blue color, found near library entrance.",
                foundLocation: "Library",
                reporterRollNo: "Admin",
                status: "pending",
                image: { url: "https://placehold.co/600x400/0000FF/FFFFFF?text=Blue+Laptop" }
            },
            {
                code: "FI-1002",
                itemName: "Black Water Bottle",
                category: "Others",
                description: "Metal water bottle, black matte finish.",
                foundLocation: "Canteen",
                reporterRollNo: "22071A1234",
                status: "verified",
                image: { url: "https://placehold.co/600x400/000000/FFFFFF?text=Water+Bottle" }
            },
            {
                code: "FI-1003",
                itemName: "Calculus Textbook",
                category: "Books",
                description: "Thomas Calculus, 14th Edition.",
                foundLocation: "B-Block 304",
                reporterRollNo: "Admin",
                status: "claimed",
                claimerDetails: {
                    name: "John Doe",
                    rollNo: "21071A0456",
                    contact: "9876543210",
                    dateHandovered: new Date()
                }
            }
        ];
        await FoundItem.insertMany(foundItems);

        const lostItems = [
            {
                itemName: "Airpods Pro",
                category: "Electronics",
                location: "Sports Complex",
                description: "White Case with 'S' written on it.",
                email: "student.demo@vnrvjiet.in",
                dateLost: new Date(Date.now() - 86400000)
            },
            {
                itemName: "Lab Record",
                category: "Books",
                location: "Chemistry Lab",
                description: "Physics Lab Record, Green cover.",
                email: "another.student@vnrvjiet.in",
                dateLost: new Date(Date.now() - 172800000)
            }
        ];
        await LostItem.insertMany(lostItems);

        console.log("✅ Demo Database Seeded Successfully!");

        if (shouldExit) {
            process.exit(0);
        }

    } catch (err) {
        console.error("❌ Seeding Failed:", err);
        if (shouldExit) {
            process.exit(1);
        } else {
            throw err;
        }
    }
};

module.exports = seedData;

if (require.main === module) {
    seedData(true);
}
