const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ["admin", "student"],
      required: true,
      default: "student"
    },
    studentId: {
      type: String,
      unique: true,
      sparse: true
    },
    active: {
      type: Boolean,
      default: true
    },
    lastLoginAt: {
      type: Date,
      default: Date.now
    },
    deactivatedAt: {
      type: Date,
      default: null
    },
    deactivationReason: {
      type: String,
      enum: ["inactivity", "manual", "graduation", null],
      default: null
    },
    graduatedAt: {
      type: Date,
      default: null
    },
    retentionDeleteAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);