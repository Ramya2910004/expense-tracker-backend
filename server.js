const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const expenseRoutes = require("./routes/expenseRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

// middleware
app.use(cors());
app.use(express.json());

// routes
app.use("/api/auth", authRoutes);
app.use("/api/expenses", expenseRoutes);

// test route
app.get("/", (req, res) => {
  res.json({ 
    message: "Expense Tracker API Running",
    mongodb: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected"
  });
});

// mongodb connection
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/expense_tracker";

// Handle MongoDB connection events
mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB connection error:", err);
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ MongoDB disconnected");
});

mongoose.connection.on("connected", () => {
  console.log("✅ MongoDB Connected");
});

mongoose
  .connect(MONGO_URI, {
    serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
  })
  .then(() => {
    console.log("✅ MongoDB Connected");
    app.listen(5000, () => {
      console.log("🚀 Server running on port 5000");
      console.log("📍 API available at http://localhost:5000");
    });
  })
  .catch((err) => {
    console.error("\n❌ ============================================");
    console.error("❌ DB Connection Error:", err.message);
    console.error("❌ ============================================\n");
    console.error("Please make sure MongoDB is running.");
    console.error("\nOptions:");
    console.error("1. Start MongoDB locally: mongod");
    console.error("2. Use MongoDB Atlas (cloud): https://www.mongodb.com/cloud/atlas");
    console.error("3. Check your .env file has correct MONGO_URI");
    console.error("\nServer will NOT start without MongoDB connection.\n");
    process.exit(1); // Exit if MongoDB connection fails
  });
