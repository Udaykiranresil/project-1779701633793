// services/zipService.js
const AdmZip = require("adm-zip");
const path = require("path");
const fs = require("fs");

function extractZip(zipPath, targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();

  if (entries.length === 0) throw new Error("ZIP archive is empty");

  // Detect single root folder and strip it
  const rootDirs = new Set(entries.map((e) => e.entryName.split("/")[0]).filter(Boolean));
  const hasSingleRoot =
    rootDirs.size === 1 &&
    entries.some((e) => e.entryName.startsWith([...rootDirs][0] + "/"));

  const rootPrefix = hasSingleRoot ? [...rootDirs][0] + "/" : "";

  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const relativePath = rootPrefix ? entry.entryName.slice(rootPrefix.length) : entry.entryName;
    if (!relativePath) continue;

    const destPath = path.join(targetDir, relativePath);
    if (!destPath.startsWith(path.resolve(targetDir))) {
      throw new Error(`Path traversal detected: ${entry.entryName}`);
    }
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, entry.getData());
  }

  console.log(`📦 Extracted ZIP → ${targetDir}`);
  return targetDir;
}

function deleteFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.warn(`⚠️ Could not delete ${filePath}:`, err.message);
  }
}

function deleteDirectory(dirPath) {
  try {
    if (dirPath && fs.existsSync(dirPath)) fs.rmSync(dirPath, { recursive: true, force: true });
  } catch (err) {
    console.warn(`⚠️ Could not delete dir ${dirPath}:`, err.message);
  }
}

module.exports = { extractZip, deleteFile, deleteDirectory };
