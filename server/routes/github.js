// routes/github.js
const express = require("express");
const axios = require("axios");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/auth");
const User = require("../models/User");

const router = express.Router();

// GET /github/connect — redirect to GitHub OAuth
// Pass JWT as ?token= query param (browser redirect, can't use headers)
router.get("/connect", (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).json({ error: "Token required" });

  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: `${process.env.SERVER_URL || "http://localhost:5000"}/github/callback`,
    scope: "repo",
    state: token, // carry JWT through OAuth flow
  });

  return res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

// GET /github/callback — GitHub redirects here after auth
router.get("/callback", async (req, res) => {
  const { code, state: jwtToken } = req.query;
  const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

  if (!code || !jwtToken) {
    return res.redirect(`${CLIENT_URL}/dashboard?github=error&msg=Missing+code+or+state`);
  }

  try {
    // Exchange code for GitHub access token
    const tokenRes = await axios.post(
      "https://github.com/login/oauth/access_token",
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${process.env.SERVER_URL || "http://localhost:5000"}/github/callback`,
      },
      { headers: { Accept: "application/json" } }
    );

    const { access_token, error: ghError } = tokenRes.data;
    if (ghError || !access_token) {
      return res.redirect(`${CLIENT_URL}/dashboard?github=error&msg=GitHub+token+exchange+failed`);
    }

    // Get GitHub username
    const ghUser = await axios.get("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    const githubUsername = ghUser.data.login;

    // Find user via JWT state
    const decoded = jwt.verify(jwtToken, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.redirect(`${CLIENT_URL}/dashboard?github=error&msg=User+not+found`);
    }

    // Persist GitHub data
    user.githubConnected = true;
    user.githubUsername = githubUsername;
    user.githubToken = access_token;
    await user.save();

    console.log(`✅ GitHub connected: ${user.email} → @${githubUsername}`);
    return res.redirect(`${CLIENT_URL}/dashboard?github=success&username=${githubUsername}`);
  } catch (err) {
    console.error("GitHub callback error:", err.message);
    return res.redirect(`${CLIENT_URL}/dashboard?github=error&msg=Internal+error`);
  }
});

// GET /github/status — return connection info for logged-in user
router.get("/status", authMiddleware, (req, res) => {
  const { githubConnected, githubUsername } = req.user;
  return res.json({ githubConnected, githubUsername });
});

// DELETE /github/disconnect
router.delete("/disconnect", authMiddleware, async (req, res) => {
  try {
    req.user.githubConnected = false;
    req.user.githubUsername = "";
    req.user.githubToken = "";
    await req.user.save();
    return res.json({ message: "GitHub disconnected" });
  } catch {
    return res.status(500).json({ error: "Failed to disconnect GitHub" });
  }
});

module.exports = router;
