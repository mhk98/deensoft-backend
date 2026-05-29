// const express = require("express");
// const cors = require("cors");
// const cookieParser = require("cookie-parser");
// const bodyParser = require("body-parser");
// const http = require("http");
// require("./models"); // Your database models (e.g., Sequelize models)
// require("dotenv").config();
// const routes = require("./app/routes"); // Import your routes
// const ApiError = require("./error/ApiError");

// const app = express();

// // // Apply CORS Middleware

// const allowedOrigins = [
//   "https://admin.eaconsultancy.org",
//   "https://login.eaconsultancy.org",
// ];

// const corsOptions = {
//   origin: (origin, callback) => {
//     if (!origin || allowedOrigins.includes(origin)) {
//       callback(null, true);
//     } else {
//       callback(new Error("Not allowed by CORS"));
//     }
//   },
//   // credentials: true, // Allow cookies
// };

// app.use(cors(corsOptions));

// // Express built-in middleware for parsing request bodies
// app.use(express.urlencoded({ extended: true }));
// app.use(express.json());
// app.use(cookieParser());

// // Static image folder
// app.use("/media", express.static("media"));

// // Main route
// app.get("/", (req, res) => {
//   res.send("Server is running");
// });

// // API routes
// app.use("/api/v1", routes);

// // Catch-all route for handling API not found
// app.use((req, res) => {
//   res.status(404).json({ error: "API not found" });
// });

// // // Global Error Handler Middleware
// // app.use((err, req, res, next) => {
// //   console.error(err);  // Log the error for debugging

// //   // Check if the error is an instance of ApiError
// //   if (err instanceof ApiError) {
// //     return res.status(err.statusCode || 500).json({
// //       message: err.message,
// //       stack: process.env.NODE_ENV === 'development' ? err.stack : undefined  // Only include stack trace in development
// //     });
// //   }

// //   // If it's any other error, respond with a generic server error
// //   res.status(500).json({
// //     message: "Internal Server Error",
// //     stack: process.env.NODE_ENV === 'development' ? err.stack : undefined // Avoid exposing stack trace in production
// //   });
// // });

// // Global error handler
// app.use((err, req, res, next) => {
//   if (err instanceof ApiError) {
//     return res.status(err.statusCode).json({
//       status: "error",
//       message: err.message,
//       // Optionally include stack trace if it's an internal error
//       ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
//     });
//   }

//   // For unexpected errors, return a generic message
//   console.error(err);
//   return res.status(500).json({
//     status: "error",
//     message: "Internal server error",
//   });
// });

// // Server setup
// const port = process.env.PORT || 5000; // Use environment variable if available
// const server = http.createServer(app);

// // Start listening
// server.listen(port, () => {
//   console.log(`Server is listening at http://localhost:${port}`);
// });

// const express = require("express");
// const cors = require("cors");
// const cookieParser = require("cookie-parser");
// const bodyParser = require("body-parser");
// const http = require("http");
// require("./models");
// require("dotenv").config();
// const routes = require("./app/routes"); // Import your routes
// const ApiError = require("./error/ApiError");

// const app = express();

// // Apply CORS Middleware
// // app.use(cors({
// //   origin: ['https://insaniat.xyz/'],
// //   credentials: true
// // }));

// app.use(cors({ origin: true, credentials: true }));

// // Express built-in middleware for parsing request bodies
// app.use(express.urlencoded({ extended: true }));
// app.use(express.json());
// app.use(cookieParser());

// // Static image folder
// app.use("/images", express.static("images"));

// // Main route
// app.get("/", (req, res) => {
//   res.send("Server is running");
// });

// // API routes
// app.use("/api/v1", routes);

// // Catch-all route for handling API not found
// app.use((req, res) => {
//   res.status(404).json({ error: "API not found" });
// });

// // Global error handler
// app.use((err, req, res, next) => {
//   if (err instanceof ApiError) {
//     return res.status(err.statusCode).json({
//       status: "error",
//       message: err.message,
//       // Optionally include stack trace if it's an internal error
//       ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
//     });
//   }

//   // For unexpected errors, return a generic message
//   console.error(err);
//   return res.status(500).json({
//     status: "error",
//     message: "Internal server error",
//   });
// });

// // Server setup
// const port = process.env.PORT || 5000; // Use environment variable if available
// const server = http.createServer(app);

// // Start listening
// server.listen(port, () => {
//   console.log(`Server is listening at http://localhost:${port}`);
// });

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const http = require("http");

const db = require("./models"); // Sequelize instance
const routes = require("./app/routes");
const ApiError = require("./error/ApiError");

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

/* ========================
   PROXY TRUST
   Required when running behind Nginx/Apache reverse proxy.
   Tells Express to trust X-Forwarded-For so rate-limiters
   and IP detection see the real client IP, not the proxy IP.
======================== */
app.set("trust proxy", 1);

/* ========================
   MIDDLEWARE
======================== */

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

/* ========================
   STATIC FILES
======================== */

app.use("/media", express.static("media"));

/* ========================
   ROUTES
======================== */

// Health check route (important for monitoring)
app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "API server is running",
  });
});

app.use("/api/v1", routes);

/* ========================
   404 HANDLER
======================== */

app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: "API not found",
  });
});

/* ========================
   GLOBAL ERROR HANDLER
======================== */

app.use((err, req, res, next) => {
  console.error("Global Error:", err);

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      status: "error",
      message: err.message,
      ...(process.env.NODE_ENV === "development" && {
        stack: err.stack,
      }),
    });
  }

  return res.status(500).json({
    status: "error",
    message: "Internal server error",
  });
});

/* ========================
   SERVER START FUNCTION
======================== */

const startServer = async () => {
  try {
    // Authenticate DB connection
    await db.sequelize.authenticate();
    console.log("✅ Database connected successfully");

    // Sync models (optional in production)
    // await db.sequelize.sync();

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to connect to database:", error);
    process.exit(1); // Exit if DB fails
  }
};

startServer();

/* ========================
   GRACEFUL SHUTDOWN
======================== */

process.on("SIGTERM", async () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  await db.sequelize.close();
  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
});

process.on("SIGINT", async () => {
  console.log("SIGINT received. Shutting down gracefully...");
  await db.sequelize.close();
  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
});
