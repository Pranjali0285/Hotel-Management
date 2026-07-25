import mongoose from "mongoose";

let isConnected = false;

const connectDB = async () => {
  mongoose.set('strictQuery', true);

  if (isConnected || mongoose.connection.readyState >= 1) {
    return;
  }

  if (!process.env.MONGODB_URL) {
    throw new Error("MONGODB_URL environment variable is missing in Vercel settings.");
  }

  try {
    const db = await mongoose.connect(process.env.MONGODB_URL);

    isConnected = db.connections[0].readyState >= 1;
    console.log("✅ Database Connected Successfully");
  } catch (error) {
    console.error("❌ Database connection error:", error.message);
    throw error;
  }
};

export default connectDB;