const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assignment",
      required: true
    },
    title: {
      type: String,
      required: true
    },
    description: {
      type: String,
      default: ""
    },
    fileName: String,
    originalFileName: String,
    filePath: String,
    fileSize: Number,
    mimeType: String,
    status: {
      type: String,
      enum: ["Submitted", "Reviewed", "Rejected"],
      default: "Submitted"
    }
  },
  { timestamps: true }
);

module.exports = 
mongoose.models.Submission ||
mongoose.model("Submission", submissionSchema);