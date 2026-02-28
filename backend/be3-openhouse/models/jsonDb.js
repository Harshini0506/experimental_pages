const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../db.json');

const readDb = () => {
    try {
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading db.json:", err);
        return { projects: [], comments: [], votes: [] };
    }
};

const writeDb = (data) => {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
        console.error("Error writing to db.json:", err);
    }
};

module.exports = { readDb, writeDb };
