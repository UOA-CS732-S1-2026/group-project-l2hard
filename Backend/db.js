const mongoose = require("mongoose");

async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("MongoDB Atlas connected");
    } catch (error) {
        console.error("Connection error:", error.message);
        process.exit(1);
    }
}

module.exports = connectDB;