import dns from "node:dns";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const connectDB = async () => {
  const mongourl = process.env.MONGO_URL;

  if (!mongourl) {
    console.error("error connecting to database: MONGO_URL is not set");
    return false;
  }

  try {
    await mongoose.connect(mongourl);
    console.log("connected to database");
    return true;
  } catch (error) {
    // Local Windows DNS resolvers in Node.js (c-ares) can refuse SRV lookups for mongodb+srv:// URIs.
    if (
      error?.code === "ECONNREFUSED" &&
      error?.syscall === "querySrv" &&
      mongourl.startsWith("mongodb+srv://")
    ) {
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(mongourl);
        console.log("connected to database");
        return true;
      } catch (retryError) {
        console.error("error connecting to database:", retryError.message);
        return false;
      }
    }

    console.error("error connecting to database:", error.message);
    return false;
  }
};

export default connectDB;