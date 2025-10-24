// server/index.js
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 5000;

// Use Render's external hostname if available
const HOST =
  process.env.RENDER_EXTERNAL_HOSTNAME
    ? `https://${process.env.RENDER_EXTERNAL_HOSTNAME}`
    : `http://localhost:${PORT}`;

app.use(cors());
app.use(express.json());

// Serve uploaded images
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

// Serve React frontend
const clientBuildPath = path.join(__dirname, "../client/build");
app.use(express.static(clientBuildPath));

// Data file
const dataPath = path.join(__dirname, "data", "final_assets.json");

// Helper functions
const readAssets = () => {
  if (!fs.existsSync(dataPath)) return [];
  const data = fs.readFileSync(dataPath, "utf-8");
  return JSON.parse(data);
};

const writeAssets = (data) => {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
};

// ---------------- API ROUTES ----------------

// Get assets
app.get("/api/assets", (req, res) => {
  try {
    let assets = readAssets();
    const { building, floor } = req.query;

    if (building) {
      assets = assets.filter((a) =>
        a.building.toLowerCase().includes(building.toLowerCase())
      );
    }
    if (floor) {
      assets = assets.filter((a) => a.floor.toLowerCase() === floor.toLowerCase());
    }

    res.json(assets);
  } catch (err) {
    console.error("Error reading assets:", err);
    res.status(500).json({ error: "Failed to load assets" });
  }
});

// Update asset
app.put("/api/assets/:id", (req, res) => {
  try {
    const assetId = req.params.id;
    const updates = req.body;

    const assets = readAssets();
    const index = assets.findIndex((a) => a.id === assetId);
    if (index === -1) return res.status(404).json({ error: "Asset not found" });

    assets[index] = { ...assets[index], ...updates, last_updated: new Date().toISOString() };
    writeAssets(assets);

    res.json(assets[index]);
  } catch (err) {
    console.error("Error updating asset:", err);
    res.status(500).json({ error: "Failed to update asset" });
  }
});

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `asset-${req.params.id}-${Date.now()}${ext}`);
  },
});

const upload = multer({ storage });

app.post("/api/assets/:id/upload-image", upload.single("image"), (req, res) => {
  try {
    const assetId = req.params.id;
    const assets = readAssets();
    const index = assets.findIndex((a) => a.id === assetId);
    if (index === -1) return res.status(404).json({ error: "Asset not found" });
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });

    const imageUrl = `${HOST}/uploads/${req.file.filename}`;
    assets[index].imageUrl = imageUrl;
    writeAssets(assets);

    res.json({ success: true, imageUrl });
  } catch (err) {
    console.error("Error uploading image:", err);
    res.status(500).json({ error: "Failed to upload image" });
  }
});

// -------- SPA fallback (AFTER all API routes) --------
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(clientBuildPath, "index.html"));
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on ${HOST}`);
});
