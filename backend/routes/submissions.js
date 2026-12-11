const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const Submission = require("../models/submission");
const Assignment = require("../models/Assignment");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

const uploadDirectory = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },
  filename: (req, file, cb) => {
    cb(null, crypto.randomUUID() + ".pdf");
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const validExtension =
      path.extname(file.originalname).toLowerCase() === ".pdf";

    if (file.mimetype !== "application/pdf" || !validExtension) {
      return cb(new Error("Only PDF files are allowed"));
    }

    cb(null, true);
  }
});

router.use(protect);

// Admin views submissions for one specific assignment
router.get("/assignment/:assignmentId", adminOnly, async (req, res) => {
  try {
    const assignment = await Assignment.findById(
      req.params.assignmentId
    );

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    const submissions = await Submission.find({
      assignment: assignment._id
    })
      .populate("student", "name email studentId")
      .populate("assignment", "title deadline")
      .sort({ createdAt: -1 });

    res.json({
      assignment,
      submissions
    });
  } catch (error) {
    console.error("Assignment submissions error:", error);

    res.status(500).json({
      message: "Could not load assignment submissions"
    });
  }
});

async function removeUploadedFile(filePath) {
  if (!filePath) return;

  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
}

// Submit assignment
router.post("/", upload.single("pdf"), async (req, res) => {
  let savedFilePath;

  try {
    if (req.user.role !== "student") {
      if (req.file) {
        await removeUploadedFile(req.file.path);
      }

      return res.status(403).json({
        message: "Only students can submit assignments"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please select a PDF file"
      });
    }

    savedFilePath = req.file.path;

    const { assignmentId, description } = req.body;

    if (!assignmentId) {
      await removeUploadedFile(savedFilePath);

      return res.status(400).json({
        message: "Assignment ID is required"
      });
    }

    const assignment = await Assignment.findOne({
      _id: assignmentId,
      active: true
    });

    if (!assignment) {
      await removeUploadedFile(savedFilePath);

      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    if (assignment.deadline < new Date()) {
      await removeUploadedFile(savedFilePath);

      return res.status(400).json({
        message: "Submission deadline has passed"
      });
    }

    const existing = await Submission.findOne({
      student: req.user._id,
      assignment: assignment._id
    });

    if (existing) {
      await removeUploadedFile(savedFilePath);

      return res.status(409).json({
        message: "You have already submitted this assignment"
      });
    }

    const submission = await Submission.create({
      student: req.user._id,
      assignment: assignment._id,
      title: assignment.title,
      description: description || "",
      fileName: req.file.filename,
      originalFileName: req.file.originalname,
      filePath: savedFilePath,
      fileSize: req.file.size,
      mimeType: req.file.mimetype
    });

    res.status(201).json({
      message: "Assignment submitted successfully",
      submission
    });
  } catch (error) {
    if (savedFilePath) {
      try {
        await removeUploadedFile(savedFilePath);
      } catch (fileError) {
        console.error("Uploaded file cleanup failed:", fileError);
      }
    }

    console.error("Submission error:", error);

    res.status(500).json({
      message: error.message || "Submission failed"
    });
  }
});

// Student gets own submissions; admin gets all.
router.get("/", async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { student: req.user._id };

    const submissions = await Submission.find(filter)
      .populate("student", "name email studentId")
      .populate("assignment", "title deadline")
      .sort({ createdAt: -1 });

    res.json(submissions);
  } catch (error) {
    console.error("Load submissions error:", error);

    res.status(500).json({
      message: "Could not load submissions"
    });
  }
});

// Download submission file
router.get("/:id/download", async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        message: "Submission not found"
      });
    }

    const isOwner =
      submission.student &&
      submission.student.toString() === req.user._id.toString();

    if (req.user.role !== "admin" && !isOwner) {
      return res.status(403).json({
        message: "You cannot download this file"
      });
    }

    if (
      !submission.filePath ||
      !fs.existsSync(submission.filePath)
    ) {
      return res.status(404).json({
        message: "File not found on server"
      });
    }

    res.download(
      submission.filePath,
      submission.originalFileName || "assignment.pdf"
    );
  } catch (error) {
    console.error("Download error:", error);

    res.status(500).json({
      message: "Download failed"
    });
  }
});

// Admin updates submission status
router.patch("/:id/status", adminOnly, async (req, res) => {
  try {
    const allowed = ["Submitted", "Reviewed", "Rejected"];

    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({
        message: "Invalid status"
      });
    }

    const submission = await Submission.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!submission) {
      return res.status(404).json({
        message: "Submission not found"
      });
    }

    res.json(submission);
  } catch (error) {
    console.error("Update submission status error:", error);

    res.status(500).json({
      message: "Could not update status"
    });
  }
});

module.exports = router;