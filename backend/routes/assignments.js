const express = require("express");
const Assignment = require("../models/Assignment");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

// All logged-in users can view active assignments
router.get("/", async (req, res) => {
  try {
    const assignments = await Assignment.find({ active: true })
      .populate("createdBy", "name")
      .sort({ deadline: 1 });

    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: "Could not load assignments" });
  }
});

// Admin creates assignment
router.post("/", adminOnly, async (req, res) => {
  try {
    const { title, description, deadline } = req.body;

  const today = new Date();
today.setHours(0, 0, 0, 0);

const selectedDeadline = new Date(`${deadline}T00:00:00`);

if (
  !title ||
  !deadline ||
  Number.isNaN(selectedDeadline.getTime()) ||
  selectedDeadline < today
) {
  return res.status(400).json({
    message: "Please enter a title and select today or a future deadline."
  });
}

    const assignment = await Assignment.create({
      title,
      description,
      deadline: new Date(deadline),
      createdBy: req.user._id
    });

    res.status(201).json(assignment);
  } catch (error) {
    res.status(500).json({ message: "Could not create assignment" });
  }
});

// Admin deactivates an assignment
router.patch("/:id/status", adminOnly, async (req, res) => {
  try {
    const assignment = await Assignment.findByIdAndUpdate(
      req.params.id,
      { active: Boolean(req.body.active) },
      { new: true }
    );

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    res.json(assignment);
  } catch (error) {
    res.status(500).json({
      message: "Could not update assignment"
    });
  }
});

module.exports = router;