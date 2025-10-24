const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || `http://localhost:${PORT}`;

app.use(cors());
app.use(express.json());

// Serve uploaded images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Serve React frontend
app.use(express.static(path.resolve(__dirname, "../client/build")));

const dataPath = path.join(__dirname, "data", "final_assets.json");
const uploadsDir = path.join(__dirname, "uploads");

// Ensure uploads directory exists
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Helper functions
function readAssets() {
  const data = fs.readFileSync(dataPath, "utf-8");
  return JSON.parse(data);
}

function writeAssets(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

// -------------------- API ROUTES -------------------- //

// GET /api/assets?building=&floor=
app.get("/api/assets", (req, res) => {
  try {
    const { building, floor } = req.query;
    let assets = readAssets();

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

// PUT /api/assets/:id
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

// -------------------- MULTER IMAGE UPLOAD -------------------- //
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `asset-${req.params.id}-${Date.now()}${ext}`);
  },
});

const upload = multer({ storage });

// POST /api/assets/:id/upload-image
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

// -------------------- CATCH-ALL FOR REACT -------------------- //
// Fixed catch-all route to avoid PathError on Render
app.get("*", (req, res) => {
  res.sendFile(path.resolve(__dirname, "../client/build/index.html"));
});


// -------------------- START SERVER -------------------- //
app.listen(PORT, () => {
  console.log(`✅ Server running on ${HOST}`);
});
