const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.use(protect, adminOnly);

// Create student
router.post("/", async (req, res) => {
  try {
    const { name, email, password, studentId } = req.body;

    if (!name || !email || !password || !studentId) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters"
      });
    }

    const existing = await User.findOne({
      $or: [
        { email: email.toLowerCase().trim() },
        { studentId: studentId.trim() }
      ]
    });

    if (existing) {
      return res.status(409).json({
        message: "Email or student ID already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const student = await User.create({
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      studentId: studentId.trim(),
      role: "student"
    });

    res.status(201).json({
      message: "Student account created",
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        role: student.role
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not create student"
    });
  }
});

// List students
router.get("/", async (req, res) => {
  try {
    const students = await User.find({ role: "student" })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (error) {
    res.status(500).json({
      message: "Could not load students"
    });
  }
});

// Activate or deactivate student
router.patch("/:id/status", async (req, res) => {
  try {
    const { active } = req.body;

    if (typeof active !== "boolean") {
      return res.status(400).json({
        message: "A valid active status is required"
      });
    }

    const student = await User.findOneAndUpdate(
      { _id: req.params.id, role: "student" },
      { active },
      { new: true }
    ).select("-password");

    if (!student) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    res.json({
      message: "Student status updated",
      student
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not update student"
    });
  }
});

module.exports = router;