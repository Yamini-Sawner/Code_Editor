const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
    },
    code: {
      type: String,
      default: "// Start coding here...\n",
    },
    language: {
      type: String,
      default: "javascript",
    },
    // Store active usernames (just for tracking, not auth)
    activeUsers: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Room", roomSchema);
