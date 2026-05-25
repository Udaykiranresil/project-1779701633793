// models/User.js — extended with GitHub fields
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    picture: {
      type: String,
      default: "",
    },
    // ── GitHub OAuth fields ──────────────────────────────────────────
    githubConnected: {
      type: Boolean,
      default: false,
    },
    githubUsername: {
      type: String,
      default: "",
    },
    githubToken: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
