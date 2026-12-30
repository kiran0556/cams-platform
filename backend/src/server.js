require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const academicYearRoutes = require("./routes/academicYearRoutes");
const sectionRoutes = require("./routes/sectionRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const studentRoutes = require("./routes/studentRoutes");
const importRoutes = require("./routes/importRoutes");
const timetableRoutes = require("./routes/timetableRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const overviewRoutes = require("./routes/overviewRoutes");
const marksRoutes = require("./routes/marksRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows Vite dev client assets during local testing
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

// Cross-Origin Resource Sharing (CORS) - supports both 1-student and 2-staff deployments
const extraOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:5173",
  process.env.STUDENT_FRONTEND_URL || "http://localhost:5173",
  process.env.STAFF_FRONTEND_URL || "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://localhost:5175",
  "http://127.0.0.1:5175",
  "http://localhost:5176",
  "http://127.0.0.1:5176",
  "http://localhost:3000",
  ...extraOrigins
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        const err = new Error("CORS origin not allowed: " + origin);
        err.statusCode = 403;
        callback(err);
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
  })
);

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));
app.use(cookieParser());

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CAMS Backend API operational",
    version: "1.0.0",
    timestamp: new Date().toISOString()
  });
});

// Authentication and session routes
app.use("/api/auth", authRoutes);

// Academic and master data routes
app.use("/api/academic-years", academicYearRoutes);
app.use("/api/sections", sectionRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/imports", importRoutes);
app.use("/api/timetables", timetableRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/overview", overviewRoutes);
app.use("/api/marks", marksRoutes);
app.use("/api/notifications", notificationRoutes);

// Global 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint '${req.originalUrl}' not found.`
  });
});

// Global Error Handler - Prevents stack trace & internal path leakage
app.use((err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error.";

  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      statusCode = 413;
      message = "Uploaded file exceeds the maximum allowed size limit.";
    } else {
      statusCode = 400;
      message = err.message || "File upload validation failed.";
    }
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier format.";
  }

  if (statusCode >= 500) {
    console.error("Unhandled error:", err.message);
    message = "Internal server error.";
  }

  res.status(statusCode).json({
    success: false,
    message
  });
});

const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`CAMS Server successfully running on port ${PORT}`);
      console.log(`API URL: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
