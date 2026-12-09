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

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedStudentId = studentId.trim();

    const existing = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { studentId: normalizedStudentId }
      ]
    });

    if (existing) {
      return res.status(409).json({
        message: "Email or student ID already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const student = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      studentId: normalizedStudentId,
      role: "student",
      active: true,
      lastLoginAt: new Date()
    });

    res.status(201).json({
      message: "Student account created",
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        role: student.role,
        active: student.active
      }
    });
  } catch (error) {
    console.error("Create student error:", error);

    res.status(500).json({
      message: "Could not create student"
    });
  }
});

// List students
router.get("/", async (req, res) => {
  try {
    const students = await User.find({
      role: "student"
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (error) {
    console.error("List students error:", error);

    res.status(500).json({
      message: "Could not load students"
    });
  }
});

// Manually activate or deactivate student
router.patch("/:id/status", async (req, res) => {
  try {
    const { active } = req.body;

    if (typeof active !== "boolean") {
      return res.status(400).json({
        message: "A valid active status is required"
      });
    }

    const student = await User.findOne({
      _id: req.params.id,
      role: "student"
    });

    if (!student) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    if (student.graduatedAt) {
      return res.status(400).json({
        message: "Graduated student cannot be reactivated here"
      });
    }

    student.active = active;

    if (active) {
      student.deactivatedAt = null;
      student.deactivationReason = null;
      student.lastLoginAt = new Date();
    } else {
      student.deactivatedAt = new Date();
      student.deactivationReason = "manual";
    }

    await student.save();

    res.json({
      message: "Student status updated",
      student
    });
  } catch (error) {
    console.error("Update status error:", error);

    res.status(500).json({
      message: "Could not update student status"
    });
  }
});

// Graduate student and schedule deletion after one year
router.patch("/:id/graduate", async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: "student"
    });

    if (!student) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    if (student.graduatedAt) {
      return res.status(409).json({
        message: "Student is already marked as graduated"
      });
    }

    const graduationDate = new Date();
    const deletionDate = new Date(graduationDate);

    deletionDate.setFullYear(
      deletionDate.getFullYear() + 1
    );

    student.active = false;
    student.graduatedAt = graduationDate;
    student.deactivatedAt = graduationDate;
    student.deactivationReason = "graduation";
    student.retentionDeleteAt = deletionDate;

    await student.save();

    res.json({
      message: "Graduation recorded. Account and records are scheduled for deletion after one year.",
      student: {
        id: student._id,
        name: student.name,
        studentId: student.studentId,
        active: student.active,
        graduatedAt: student.graduatedAt,
        retentionDeleteAt: student.retentionDeleteAt
      }
    });
  } catch (error) {
    console.error("Graduate student error:", error);

    res.status(500).json({
      message: "Could not update graduation status"
    });
  }
});

module.exports = router;