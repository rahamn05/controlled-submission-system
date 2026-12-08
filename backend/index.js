require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const Submission = require("./models/submission");

const app = express();

const PORT = process.env.PORT || 5000;

// Create uploads directory automatically
const uploadDirectory = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json());

// Home API
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Student Submission Management API is running!"
  });
});

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      crypto.randomUUID() + ".pdf";

    cb(null, uniqueName);
  }
});

// PDF validation
const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (
    extension === ".pdf" &&
    file.mimetype === "application/pdf"
  ) {
    return cb(null, true);
  }

  cb(new Error("Only PDF files are allowed!"));
};

// Upload configuration
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// POST: Upload assignment
app.post(
  "/api/submissions",
  upload.single("pdf"),
  async (req, res) => {
    try {
      const { title, description } = req.body;

      if (!title || !title.trim()) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }

        return res.status(400).json({
          success: false,
          message: "Assignment title is required."
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a PDF file."
        });
      }

      const submission = await Submission.create({
        title: title.trim(),
        description: description || "",
        status: "Submitted",
        fileName: req.file.filename,
        originalFileName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype
      });

      res.status(201).json({
        success: true,
        message: "Assignment submitted successfully!",
        submission: {
          id: submission._id,
          title: submission.title,
          description: submission.description,
          status: submission.status,
          submittedAt: submission.submittedAt,
          originalFileName: submission.originalFileName,
          fileSize: submission.fileSize
        }
      });

    } catch (error) {
      console.error("Upload Error:", error);

      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        success: false,
        message: "Failed to submit assignment."
      });
    }
  }
);

// GET: View all submissions
app.get("/api/submissions", async (req, res) => {
  try {
    const submissions = await Submission.find()
      .sort({ submittedAt: -1 })
      .select("-filePath");

    res.json({
      success: true,
      count: submissions.length,
      submissions
    });

  } catch (error) {
    console.error("Fetch Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch submissions."
    });
  }
});

// GET: Download PDF
app.get(
  "/api/submissions/:id/download",
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid submission ID."
        });
      }

      const submission = await Submission.findById(
        req.params.id
      );

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: "Submission not found."
        });
      }

      const filePath = path.join(
        uploadDirectory,
        submission.fileName
      );

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          success: false,
          message: "PDF file not found."
        });
      }

      res.download(
        filePath,
        submission.originalFileName
      );

    } catch (error) {
      console.error("Download Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to download PDF."
      });
    }
  }
);

// Multer and other error handling
app.use((error, req, res, next) => {
  console.error("Server Error:", error.message);

  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "PDF must be smaller than 10 MB."
          : error.message
    });
  }

  res.status(400).json({
    success: false,
    message: error.message || "Something went wrong."
  });
});

// Start server after MongoDB connects
async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URL);

    console.log("MongoDB Connected Successfully");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
}

startServer();