const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_FILE = path.join(__dirname, '../db.json');

const defaultData = {
    users: [
        {
            _id: "user-demo-student",
            name: "Demo Student",
            email: "student.demo@vnrvjiet.in",
            role: "user",
            hasPassword: false
        },
        {
            _id: "user-demo-security",
            name: "Demo Security",
            email: "security.demo@vnrvjiet.in",
            role: "security-office",
            hasPassword: false
        }
    ],
    admins: [
        {
            _id: "admin-demo-id",
            username: "admin.demo",
            email: "admin.demo@vnrvjiet.in",
            password: "demo_password_hash_placeholder"
        }
    ],
    foundItems: [
        {
            _id: "fi-1001",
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
            _id: "fi-1002",
            code: "FI-1002",
            itemName: "Black Water Bottle",
            category: "Others",
            description: "Metal water bottle, black matte finish.",
            foundLocation: "Canteen",
            reporterRollNo: "22071A1234",
            status: "verified",
            image: { url: "https://placehold.co/600x400/000000/FFFFFF?text=Water+Bottle" }
        }
    ],
    lostItems: [
        {
            _id: "li-1001",
            itemName: "Airpods Pro",
            category: "Electronics",
            location: "Sports Complex",
            description: "White Case with 'S' written on it.",
            email: "student.demo@vnrvjiet.in",
            dateLost: new Date(Date.now() - 86400000).toISOString()
        }
    ],
    emailNotifications: []
};

// Initialize DB if not exists
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2));
}

const readDb = () => {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading db.json:', error);
        return defaultData;
    }
};

const writeDb = (data) => {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error writing to db.json:', error);
    }
};

const jsonDb = {
    find: (collection, filter = {}) => {
        const items = readDb()[collection] || [];
        if (Object.keys(filter).length === 0) return items;

        return items.filter(item => {
            return Object.entries(filter).every(([key, value]) => {
                // Support both exact match and checking if value is in array (for ADMIN_EMAILS)
                if (Array.isArray(value)) return value.includes(item[key]);
                return item[key] === value;
            });
        });
    },

    findOne: (collection, filter = {}) => {
        const items = readDb()[collection] || [];
        return items.find(item => {
            return Object.entries(filter).every(([key, value]) => {
                return item[key] === value || item._id === value || item.id === value;
            });
        });
    },

    findById: (collection, id) => {
        const items = readDb()[collection] || [];
        return items.find(item => item._id === id || item.id === id);
    },

    insertOne: (collection, item) => {
        const db = readDb();
        if (!db[collection]) db[collection] = [];

        const newItem = {
            _id: uuidv4(),
            createdAt: new Date().toISOString(),
            ...item
        };

        db[collection].push(newItem);
        writeDb(db);
        return newItem;
    },

    insertMany: (collection, newItems) => {
        const db = readDb();
        if (!db[collection]) db[collection] = [];

        const itemsWithIds = newItems.map(item => ({
            _id: uuidv4(),
            createdAt: new Date().toISOString(),
            ...item
        }));

        db[collection].push(...itemsWithIds);
        writeDb(db);
        return itemsWithIds;
    },

    updateOne: (collection, filter, updates) => {
        const db = readDb();
        const items = db[collection] || [];

        const index = items.findIndex(item => {
            if (typeof filter === 'string') return item._id === filter || item.id === filter;
            return Object.entries(filter).every(([key, value]) => item[key] === value || item._id === value || item.id === value);
        });

        if (index !== -1) {
            db[collection][index] = {
                ...db[collection][index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            writeDb(db);
            return db[collection][index];
        }
        return null;
    },

    deleteOne: (collection, filter) => {
        const db = readDb();
        const items = db[collection] || [];

        const initialLength = items.length;
        db[collection] = items.filter(item => {
            if (typeof filter === 'string') return item._id !== filter && item.id !== filter;
            return !Object.entries(filter).every(([key, value]) => item[key] === value || item._id === value || item.id === value);
        });

        writeDb(db);
        return db[collection].length !== initialLength;
    },

    countDocuments: (collection, filter = {}) => {
        return jsonDb.find(collection, filter).length;
    },

    clearAll: () => {
        writeDb(defaultData);
    },

    reset: () => {
        writeDb(defaultData);
    }
};

module.exports = jsonDb;
