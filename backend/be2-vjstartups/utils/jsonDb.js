const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_FILE = path.join(__dirname, '../db.json');

const defaultData = {
    problems: [],
    ideas: [],
    startups: [],
    emails: [],
    questionnaires: []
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
            return Object.entries(filter).every(([key, value]) => item[key] === value);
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
            ...item
        };

        db[collection].push(newItem);
        writeDb(db);
        return newItem;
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
                updatedAt: new Date()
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

    clearAll: () => {
        writeDb(defaultData);
    },

    reset: () => {
        writeDb(defaultData);
    }
};

module.exports = jsonDb;
