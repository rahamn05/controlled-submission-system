const fs = require("fs/promises");
const path = require("path");

const User = require("../models/User");
const Submission = require("../models/submission");

const uploadDirectory = path.resolve(__dirname, "..", "uploads");

const THREE_MONTHS = 3;

let maintenanceRunning = false;

function getInactivityCutoff() {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - THREE_MONTHS);
  return cutoff;
}

async function deleteStudentData(student) {
  const submissions = await Submission.find({
    student: student._id
  }).select("filePath");

  // Validate every path before deleting anything.
  for (const submission of submissions) {
    if (!submission.filePath) continue;

    const resolvedPath = path.resolve(submission.filePath);
    const relativePath = path.relative(
      uploadDirectory,
      resolvedPath
    );

    const isInsideUploads =
      relativePath !== "" &&
      !relativePath.startsWith("..") &&
      !path.isAbsolute(relativePath);

    if (!isInsideUploads) {
      throw new Error(
        `Unsafe file path for student ${student._id}. Cleanup skipped.`
      );
    }
  }

  // Delete uploaded PDFs.
  for (const submission of submissions) {
    if (!submission.filePath) continue;

    try {
      await fs.unlink(path.resolve(submission.filePath));
      console.log("Deleted PDF:", submission.filePath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }
  }

  // Delete the student's submission records.
  await Submission.deleteMany({
    student: student._id
  });

  // Delete the student account last.
  await User.deleteOne({
    _id: student._id,
    role: "student"
  });

  console.log(
    `Permanently deleted student account: ${student._id}`
  );
}

async function runAccountMaintenance() {
  if (maintenanceRunning) {
    console.log("Account maintenance already running.");
    return;
  }

  maintenanceRunning = true;

  try {
    const now = new Date();

    // Existing students without login history receive a
    // fresh three-month grace period on first activation.
    const migrationResult = await User.updateMany(
      {
        role: "student",
        $or: [
          { lastLoginAt: null },
          { lastLoginAt: { $exists: false } }
        ]
      },
      {
        $set: {
          lastLoginAt: now
        }
      }
    );

    if (migrationResult.modifiedCount > 0) {
      console.log(
        `Started grace period for ${migrationResult.modifiedCount} existing students.`
      );
    }

    // Graduated students: delete after one-year retention.
    const graduatedStudents = await User.find({
      role: "student",
      graduatedAt: { $ne: null },
      retentionDeleteAt: { $lte: now }
    });

    for (const student of graduatedStudents) {
      try {
        await deleteStudentData(student);
      } catch (error) {
        console.error(
          `Graduated student cleanup failed (${student._id}):`,
          error.message
        );
      }
    }

    // Inactive students: delete after three months.
    // Graduated students are excluded from this rule.
    const cutoff = getInactivityCutoff();

    const inactiveStudents = await User.find({
      role: "student",
      graduatedAt: null,
      lastLoginAt: { $lte: cutoff }
    });

    for (const student of inactiveStudents) {
      try {
        await deleteStudentData(student);
      } catch (error) {
        console.error(
          `Inactive student cleanup failed (${student._id}):`,
          error.message
        );
      }
    }

    console.log("Account maintenance completed:", now.toISOString());
  } catch (error) {
    console.error("Account maintenance error:", error);
  } finally {
    maintenanceRunning = false;
  }
}

function startAccountMaintenance() {
  // Run once after the database connects.
  runAccountMaintenance();

  // Run again every 24 hours.
  const interval = setInterval(
    runAccountMaintenance,
    24 * 60 * 60 * 1000
  );

  interval.unref();

  console.log("Automatic account maintenance started.");
}

module.exports = {
  startAccountMaintenance,
  runAccountMaintenance
};