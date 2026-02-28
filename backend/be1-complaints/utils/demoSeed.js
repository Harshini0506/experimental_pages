const seedDemoData = async (db) => {
    console.log("🌱 Seeding Demo Data...");

    const complaintsCollection = db.collection("complaintsCollection");
    const adminsCollection = db.collection("adminsCollection");
    const superAdminCollection = db.collection("superAdminCollection");
    const flaggedusersCollection = db.collection("flaggedusersCollection");

    // Clear existing demo data
    await complaintsCollection.deleteMany({});
    await adminsCollection.deleteMany({});
    await superAdminCollection.deleteMany({});
    await flaggedusersCollection.deleteMany({});

    // Seed Admin
    await adminsCollection.insertMany([
        {
            email: "admin.demo@example.com",
            name: "Demo Admin",
            category: "IT & Networking",
        },
        {
            email: "admin.demo@example.com",
            name: "Demo Admin",
            category: "Hostel",
        },
    ]);

    // Seed Super Admin
    await superAdminCollection.insertOne({
        email: "superadmin.demo@example.com",
        name: "Demo Super Admin",
    });

    // Seed Sample Complaints
    await complaintsCollection.insertMany([
        {
            complaint_id: "DEMO001",
            title: "WiFi not working in Room 101",
            description: "The internet has been slow for 3 days.",
            category: "IT & Networking",
            user_id: "student.demo@example.com",
            status: "Pending",
            timestamp: new Date(),
            priority_score: 50,
            likes: 2,
            dislikes: 0,
            comments: [],
        },
        {
            complaint_id: "DEMO002",
            title: "Broken fan in Room 202",
            description: "The fan in room 202 is making loud noise.",
            category: "Electrical",
            user_id: "student.demo@example.com",
            status: "Ongoing",
            timestamp: new Date(Date.now() - 86400000),
            priority_score: 30,
            likes: 1,
            dislikes: 0,
            comments: [
                {
                    id: Date.now(),
                    text: "We are look into it.",
                    role: "admin",
                    timestamp: new Date().toISOString(),
                    email: "admin.demo@example.com",
                }
            ],
        },
    ]);

    console.log("✅ Demo Data Seeded successfully.");
};

module.exports = { seedDemoData };
