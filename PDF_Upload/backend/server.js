import "dotenv/config";

import express from "express";

import cors from "cors";

import multer from "multer";

import { rateLimit } from "express-rate-limit";

import resumeRoutes from "./src/routes/resumeRoutes.js";

const app = express();

const PORT = process.env.PORT || 5000;

if (

  !process.env.GEMINI_API_KEY ||

  !process.env.GEMINI_MODEL

) {

  throw new Error(
    "Gemini API key and model are required"
  );

}

app.use(cors({

  origin:
    process.env.FRONTEND_URL ||
    "http://localhost:5173"

}));

app.use(express.json({

  limit: "100kb"

}));

const resumeLimiter = rateLimit({

  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {

    success: false,

    message: "Too many requests. Try again later."

  }

});

app.get("/", (req, res) => {

  res.send("AI Resume Reader API is running");

});

app.use(

  "/api/resume",

  resumeLimiter,

  resumeRoutes

);

app.use((error, req, res, next) => {

  if (res.headersSent) {

    return next(error);

  }

  if (error instanceof multer.MulterError) {

    return res.status(

      error.code === "LIMIT_FILE_SIZE"
        ? 413
        : 400

    ).json({

      success: false,

      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "File cannot exceed 5 MB"
          : "Invalid file upload"

    });

  }

  if (Number(error.status) === 429) {

    return res.status(429).json({

      success: false,

      message: "AI request limit reached. Try again later."

    });

  }

  if (Number(error.status) === 503) {

    return res.status(503).json({

      success: false,

      message: "AI service is temporarily unavailable"

    });

  }

  const status = [400, 413, 415, 422]
    .includes(error.status)
      ? error.status
      : 500;

  res.status(status).json({

    success: false,

    message:
      status === 500
        ? "Unable to analyze resume"
        : error.message

  });

});

app.listen(PORT, () => {

  console.log(
    `Server running on port ${PORT}`
  );

});