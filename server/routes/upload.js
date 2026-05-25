// routes/upload.js
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const authMiddleware = require("../middleware/auth");
const { extractZip, deleteFile, deleteDirectory } = require("../services/zipService");
const { createRepository, pushToGitHub } = require("../services/githubService");
const { sendDeploymentEmail } = require("../services/emailService");

const router = express.Router();

// Multer setup
const UPLOADS_DIR = path.join(__dirname, "../uploads");
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${unique}-${file.originalname}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const isZip =
    file.mimetype === "application/zip" ||
    file.mimetype === "application/x-zip-compressed" ||
    file.originalname.toLowerCase().endsWith(".zip");
  isZip ? cb(null, true) : cb(new Error("Only .zip files are allowed"), false);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } });

// POST /upload/project
router.post(
  "/project",
  authMiddleware,
  (req, res, next) => {
    upload.single("project")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({
          error: err.code === "LIMIT_FILE_SIZE" ? "File too large. Max 50 MB." : err.message,
        });
      }
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  async (req, res) => {
    const zipPath = req.file?.path;

    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    if (!req.user.githubConnected || !req.user.githubToken) {
      deleteFile(zipPath);
      return res.status(400).json({ error: "GitHub account not connected. Please connect GitHub first." });
    }

    const repoName = `project-${Date.now()}`;
    const projectDir = path.join(__dirname, "../projects", repoName);

    try {
      // 1. Extract ZIP
      extractZip(zipPath, projectDir);
      deleteFile(zipPath);

      // 2. Create GitHub repo
      const { repoUrl } = await createRepository(req.user.githubToken, repoName);

      // 3. Push files
      await pushToGitHub(projectDir, req.user.githubToken, req.user.githubUsername, repoName);

      // 4. Cleanup
      deleteDirectory(projectDir);

      // 5. Send email (non-fatal)
      try {
        await sendDeploymentEmail(req.user.email, req.user.name, repoUrl, repoName);
      } catch (emailErr) {
        console.error("⚠️ Email failed:", emailErr.message);
      }

      return res.status(200).json({ message: "Project deployed successfully!", repoUrl, repoName });
    } catch (err) {
      console.error("Deploy error:", err.message);
      deleteFile(zipPath);
      deleteDirectory(projectDir);

      if (err.message?.includes("path traversal")) return res.status(400).json({ error: "Invalid ZIP: path traversal detected" });
      if (err.message?.includes("empty")) return res.status(400).json({ error: "ZIP archive is empty" });
      if (err.response?.status === 422) return res.status(400).json({ error: "Repository already exists on GitHub. Try again." });
      if (err.response?.status === 401) return res.status(401).json({ error: "GitHub token expired. Please reconnect GitHub." });

      return res.status(500).json({ error: "Deployment failed: " + err.message });
    }
  }
);

module.exports = router;
