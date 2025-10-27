// server/index.js
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 5000;

// Render automatically sets HOST to the public URL
const HOST = process.env.HOST || `http://localhost:${PORT}`;

app.use(cors());
app.use(express.json());

// -------- Uploaded Images --------
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

// -------- Frontend (React Build) --------
const clientBuildPath = path.join(__dirname, "../client/build");

// Only serve React build if it exists
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));

  // Serve React SPA for non-API routes
  app.use((req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientBuildPath, "index.html"));
  });

  console.log("✅ React build detected — serving frontend + backend");
} else {
  console.log("⚙️ React build not found — Backend API running fine locally!");
}

// -------- Data Files --------
const dataPath = path.join(__dirname, "data", "final_assets.json");
const usersPath = path.join(__dirname, "data", "users.json");

// Helper functions
const readAssets = () => {
  if (!fs.existsSync(dataPath)) return [];
  const data = fs.readFileSync(dataPath, "utf-8");
  return JSON.parse(data);
};

const writeAssets = (data) => {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
};

const readUsers = () => {
  if (!fs.existsSync(usersPath)) {
    console.warn("⚠️ users.json not found! Creating default admin user...");
    const defaultUsers = [
      {
        userId: "admin",
        password: "admin123",
        name: "Administrator",
        role: "Admin",
        email: "admin@spring8.jp"
      }
    ];
    writeUsers(defaultUsers);
    return defaultUsers;
  }
  const data = fs.readFileSync(usersPath, "utf-8");
  return JSON.parse(data);
};

const writeUsers = (data) => {
  const dataDir = path.join(__dirname, "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(usersPath, JSON.stringify(data, null, 2));
};

// Simple token generation (for production, use JWT)
const generateToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

// In-memory token storage (for production, use Redis or database)
const activeSessions = new Map();

// ---------------- AUTHENTICATION ROUTES ----------------

// Login endpoint
app.post("/api/auth/login", (req, res) => {
  try {
    const { userId, password } = req.body;

    if (!userId || !password) {
      return res.status(400).json({ error: "User ID and password are required" });
    }

    const users = readUsers();
    const user = users.find(
      (u) => u.userId === userId && u.password === password
    );

    if (!user) {
      return res.status(401).json({ error: "Invalid user ID or password" });
    }

    // Generate token
    const token = generateToken();
    
    // Store session
    activeSessions.set(token, {
      userId: user.userId,
      name: user.name,
      role: user.role,
      loginTime: new Date().toISOString(),
    });

    // Return user info without password
    const { password: _, ...userWithoutPassword } = user;

    console.log(`✅ User logged in: ${user.name} (${user.userId})`);

    res.json({
      success: true,
      token,
      user: userWithoutPassword,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// Logout endpoint
app.post("/api/auth/logout", (req, res) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (token && activeSessions.has(token)) {
      const session = activeSessions.get(token);
      console.log(`👋 User logged out: ${session.name}`);
      activeSessions.delete(token);
    }

    res.json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ error: "Logout failed" });
  }
});

// Verify token endpoint (optional - for checking if session is valid)
app.get("/api/auth/verify", (req, res) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (!token || !activeSessions.has(token)) {
      return res.status(401).json({ valid: false, error: "Invalid or expired token" });
    }

    const session = activeSessions.get(token);
    res.json({ valid: true, user: session });
  } catch (err) {
    console.error("Token verification error:", err);
    res.status(500).json({ valid: false, error: "Verification failed" });
  }
});

// Middleware to protect routes (optional - if you want to enforce auth on API)
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token || !activeSessions.has(token)) {
    return res.status(401).json({ error: "Unauthorized. Please login." });
  }

  req.user = activeSessions.get(token);
  next();
};

// ---------------- ASSET ROUTES ----------------

// Get assets (currently unprotected, but you can add authMiddleware)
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
      assets = assets.filter(
        (a) => a.floor.toLowerCase() === floor.toLowerCase()
      );
    }

    res.json(assets);
  } catch (err) {
    console.error("Error reading assets:", err);
    res.status(500).json({ error: "Failed to load assets" });
  }
});

// Update asset (you can add authMiddleware here if needed)
app.put("/api/assets/:id", (req, res) => {
  try {
    const assetId = req.params.id;
    const updates = req.body;

    const assets = readAssets();
    const index = assets.findIndex((a) => a.id === assetId);
    if (index === -1)
      return res.status(404).json({ error: "Asset not found" });

    assets[index] = {
      ...assets[index],
      ...updates,
      last_updated: new Date().toISOString(),
    };
    writeAssets(assets);

    res.json(assets[index]);
  } catch (err) {
    console.error("Error updating asset:", err);
    res.status(500).json({ error: "Failed to update asset" });
  }
});

// -------- Multer for Image Uploads --------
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

// -------- Server Start --------
app.listen(PORT, () => {
  console.log(`🚀 Backend running at ${HOST}`);
  console.log(`🔐 Authentication enabled`);
  console.log(`📊 Assets API available at ${HOST}/api/assets`);
});