const path = require('path');
const jsonDb = require('../utils/jsonDb');

const demoProblems = [
    {
        problemId: "1",
        title: "Wastage of Food in College Mess",
        description: "Over 50kg of food is wasted daily in the college mess due to lack of real-time requirement tracking and inefficient distribution systems.",
        briefparagraph: "Reducing food waste through technology and smart tracking.",
        category: "Sustainability",
        severity: "High",
        upvotes: 45,
        upvotedBy: ['student1.demo@vjstartup.com', 'student2.demo@vjstartup.com'],
        addedByName: 'Student One',
        addedByEmail: 'student1.demo@vjstartup.com',
        tags: ["environment", "waste-management", "college-life"],
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    },
    {
        problemId: "2",
        title: "Inefficient Campus Parking",
        description: "Students spend an average of 15-20 minutes finding a parking spot during peak hours, leading to classes being missed and increased stress.",
        briefparagraph: "Smart parking solutions for crowded campuses using IoT.",
        category: "Infrastructure",
        severity: "Medium",
        upvotes: 68,
        upvotedBy: ['student2.demo@vjstartup.com'],
        addedByName: 'Student Two',
        addedByEmail: 'student2.demo@vjstartup.com',
        tags: ["iot", "smart-city", "mobility"],
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
    },
    {
        problemId: "3",
        title: "Late Night Bus Connectivity",
        description: "Students working late on projects or research find it difficult to commute home as public transport frequency drops significantly after 8 PM.",
        briefparagraph: "Solving the last-mile connectivity for night-shift students.",
        category: "Transportation",
        severity: "Medium",
        upvotes: 32,
        upvotedBy: [],
        addedByName: 'Student One',
        addedByEmail: 'student1.demo@vjstartup.com',
        tags: ["transport", "safety", "commute"],
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    }
];

const demoIdeas = [
    {
        ideaId: "idea-101",
        title: "FoodConnect - Mess Optimization",
        description: "A mobile app where students mark their meal attendance 2 hours in advance, reducing prepared food waste by 30%. It also allows donating excess food to local NGOs.",
        relatedProblemId: "1",
        stage: 4,
        mentor: "Prof. Sharma",
        contact: "9876543210",
        targetCustomers: "College Canteens, Messes, Event Organizers",
        addedByName: 'Student One',
        addedByEmail: 'student1.demo@vjstartup.com',
        team: [
            { name: 'Student One', email: 'student1.demo@vjstartup.com', role: 'Founder & Tech Lead' },
            { name: 'Student Two', email: 'student2.demo@vjstartup.com', role: 'Operations Lead' }
        ],
        upvotes: 24,
        upvotedBy: ['student2.demo@vjstartup.com'],
        comments: [
            {
                _id: 'c1',
                author: 'Student Two',
                email: 'student2.demo@vjstartup.com',
                content: 'Great initiative! This could actually save a lot of resources.',
                createdAt: new Date(),
                likes: [],
                replies: []
            }
        ],
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
    },
    {
        ideaId: "idea-102",
        title: "ParkSmart VNR",
        description: "Using inexpensive ultrasonic sensors to track parking occupancy and a dashboard to guide students to available spots in real-time.",
        relatedProblemId: "2",
        stage: 3,
        mentor: "Dr. Reddy",
        addedByName: 'Student Two',
        addedByEmail: 'student2.demo@vjstartup.com',
        team: [
            { name: 'Student Two', email: 'student2.demo@vjstartup.com', role: 'Project Lead' }
        ],
        upvotes: 15,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    }
];

const demoStartups = [
    {
        id: "startup-1",
        startupName: "MessLess Tech",
        tagline: "No Plate Left Behind",
        description: "MessLess uses AI to predict food requirement in large institutions. After successful pilots in 2 colleges, we are now expanding to commercial corporate offices.",
        logo: "https://api.dicebear.com/7.x/identicon/svg?seed=messless",
        founders: "Student One, Student Two",
        stage: 7,
        fundingStatus: "pre-seed",
        fundingAmount: "₹2,00,000",
        revenue: "₹50,000/month",
        incorporationStatus: "incorporated",
        ideaId: "idea-101",
        createdBy: "student1.demo@vjstartup.com",
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        views: 245,
        upvotes: 89
    },
    {
        id: "startup-2",
        startupName: "VNR Commute",
        tagline: "Safe Rides, Late Nights",
        description: "A subscription-based shuttle service exclusively for students and faculty, operating safely during late-night hours between campus neighborhoods.",
        logo: "https://api.dicebear.com/7.x/identicon/svg?seed=commute",
        founders: "Student One",
        stage: 5,
        fundingStatus: "bootstrapped",
        incorporationStatus: "not_incorporated",
        ideaId: null,
        createdBy: "student1.demo@vjstartup.com",
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        views: 120,
        upvotes: 45
    }
];

const seedData = async () => {
    try {
        console.log('🌱 Starting Demo Seeding...');

        // Clear and Reset DB
        jsonDb.reset();
        console.log('✅ Cleared existing db.json');

        // Seed Problems
        demoProblems.forEach(p => jsonDb.insertOne('problems', p));
        console.log('✅ Seeded Problems');

        // Seed Ideas
        demoIdeas.forEach(i => jsonDb.insertOne('ideas', i));
        console.log('✅ Seeded Ideas');

        // Seed Startups
        demoStartups.forEach(s => jsonDb.insertOne('startups', s));
        console.log('✅ Seeded Startups');

        console.log('✨ Demo Seeding Completed Successfully! Data stored in db.json');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding Error:', error);
        process.exit(1);
    }
};

seedData();
