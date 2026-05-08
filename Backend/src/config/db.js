import mongoose from "mongoose";

async function connectDB() {
  try {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error(
        "MONGODB_URI is missing. Make sure Backend/.env exists and contains MONGODB_URI."
      );
    }

    await mongoose.connect(mongoUri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 5000,
    });

    console.log("MongoDB Atlas connected");
    return true;
  } catch (error) {
    console.error("Connection error:", error.message);
    return false;
  }
}

export default connectDB;
