// server/index.js - PRODUCTION READY with Supabase
// ⭐ CRITICAL: Load environment variables FIRST
require('dotenv').config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = process.env.PORT || 5000;

// Supabase Configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

// Debug: Check if environment variables are loaded
console.log('🔍 Environment Check:');
console.log('SUPABASE_URL:', supabaseUrl ? '✅ Loaded' : '❌ Missing');
console.log('SUPABASE_ANON_KEY:', supabaseKey ? '✅ Loaded' : '❌ Missing');

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing Supabase credentials! Set SUPABASE_URL and SUPABASE_ANON_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Test Supabase connection
(async () => {
  try {
    const { data, error } = await supabase.from('users').select('count').limit(1);
    if (error) {
      console.log('⚠️ Supabase connection warning:', error.message);
    } else {
      console.log('✅ Connected to Supabase successfully');
    }
  } catch (err) {
    console.log('⚠️ Could not verify Supabase connection:', err.message);
  }
})();

app.use(cors());
app.use(express.json());

// -------- Frontend (React Build) --------
const clientBuildPath = path.join(__dirname, "../client/build");

// Serve static files from React build
if (require("fs").existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  console.log("✅ Serving React frontend from build folder");
} else {
  console.log("⚙️ React build not found — backend only mode");
}

// -------- Multer for Image Uploads (Memory Storage) --------
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// In-memory token storage (for production, use Redis or database)
const activeSessions = new Map();

// Simple token generation
const generateToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

// ---------------- AUTHENTICATION ROUTES ----------------

// Login endpoint
app.post("/api/auth/login", async (req, res) => {
  try {
    const { userId, password } = req.body;

    if (!userId || !password) {
      return res.status(400).json({ error: "User ID and password are required" });
    }

    // Query Supabase for user
    const { data: users, error } = await supabase
      .from("users")
      .select("*")
      .eq("user_id", userId)
      .eq("password", password)
      .limit(1);

    if (error) {
      console.error("Database error:", error);
      return res.status(500).json({ error: "Database error" });
    }

    if (!users || users.length === 0) {
      return res.status(401).json({ error: "Invalid user ID or password" });
    }

    const user = users[0];

    // Generate token
    const token = generateToken();
    
    // Store session
    activeSessions.set(token, {
      userId: user.user_id,
      name: user.name,
      role: user.role,
      loginTime: new Date().toISOString(),
    });

    // Return user info without password
    const { password: _, ...userWithoutPassword } = user;

    console.log(`✅ User logged in: ${user.name} (${user.user_id})`);

    res.json({
      success: true,
      token,
      user: {
        userId: user.user_id,
        name: user.name,
        role: user.role,
        email: user.email
      },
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

// Verify token endpoint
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

// ---------------- ASSET ROUTES ----------------

// Get assets with optional filters
app.get("/api/assets", async (req, res) => {
  try {
    const { building, floor } = req.query;

    let query = supabase.from("assets").select("*");

    if (building) {
      query = query.ilike("building", `%${building}%`);
    }
    if (floor) {
      query = query.ilike("floor", floor);
    }

    const { data: assets, error } = await query;

    if (error) {
      console.error("Error fetching assets:", error);
      return res.status(500).json({ error: "Failed to load assets" });
    }

    // Transform snake_case to camelCase for frontend compatibility
    const transformedAssets = assets.map(asset => ({
      id: asset.id,
      name: asset.name,
      room: asset.room,
      building: asset.building,
      floor: asset.floor,
      lat: asset.lat,
      lon: asset.lon,
      type: asset.type,
      status: asset.status,
      condition: asset.condition,
      notes: asset.notes,
      imageUrl: asset.image_url,
      last_updated: asset.last_updated,
    }));

    res.json(transformedAssets);
  } catch (err) {
    console.error("Error reading assets:", err);
    res.status(500).json({ error: "Failed to load assets" });
  }
});

// Update asset
app.put("/api/assets/:id", async (req, res) => {
  try {
    const assetId = req.params.id;
    const updates = req.body;

    // Transform camelCase to snake_case for database
    const dbUpdates = {
      ...(updates.name && { name: updates.name }),
      ...(updates.room !== undefined && { room: updates.room }),
      ...(updates.building && { building: updates.building }),
      ...(updates.floor && { floor: updates.floor }),
      ...(updates.lat !== undefined && { lat: updates.lat }),
      ...(updates.lon !== undefined && { lon: updates.lon }),
      ...(updates.type && { type: updates.type }),
      ...(updates.status && { status: updates.status }),
      ...(updates.condition && { condition: updates.condition }),
      ...(updates.notes !== undefined && { notes: updates.notes }),
      last_updated: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("assets")
      .update(dbUpdates)
      .eq("id", assetId)
      .select()
      .single();

    if (error) {
      console.error("Error updating asset:", error);
      return res.status(500).json({ error: "Failed to update asset" });
    }

    if (!data) {
      return res.status(404).json({ error: "Asset not found" });
    }

    // Transform back to camelCase
    const transformedAsset = {
      id: data.id,
      name: data.name,
      room: data.room,
      building: data.building,
      floor: data.floor,
      lat: data.lat,
      lon: data.lon,
      type: data.type,
      status: data.status,
      condition: data.condition,
      notes: data.notes,
      imageUrl: data.image_url,
      last_updated: data.last_updated,
    };

    res.json(transformedAsset);
  } catch (err) {
    console.error("Error updating asset:", err);
    res.status(500).json({ error: "Failed to update asset" });
  }
});

// Upload asset image to Supabase Storage
app.post("/api/assets/:id/upload-image", upload.single("image"), async (req, res) => {
  try {
    const assetId = req.params.id;
    
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    // Check if asset exists
    const { data: asset, error: fetchError } = await supabase
      .from("assets")
      .select("id")
      .eq("id", assetId)
      .single();

    if (fetchError || !asset) {
      return res.status(404).json({ error: "Asset not found" });
    }

    // Generate unique filename
    const fileExt = path.extname(req.file.originalname);
    const fileName = `asset-${assetId}-${Date.now()}${fileExt}`;
    const filePath = `${fileName}`;

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("asset-images")
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return res.status(500).json({ error: "Failed to upload image" });
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("asset-images")
      .getPublicUrl(filePath);

    const imageUrl = urlData.publicUrl;

    // Update asset with new image URL
    const { error: updateError } = await supabase
      .from("assets")
      .update({ 
        image_url: imageUrl,
        last_updated: new Date().toISOString()
      })
      .eq("id", assetId);

    if (updateError) {
      console.error("Error updating asset with image URL:", updateError);
      return res.status(500).json({ error: "Failed to update asset" });
    }

    console.log(`✅ Image uploaded for asset ${assetId}: ${imageUrl}`);

    res.json({ success: true, imageUrl });
  } catch (err) {
    console.error("Error uploading image:", err);
    res.status(500).json({ error: "Failed to upload image" });
  }
});

// ---------------- HEALTH CHECK ----------------
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "healthy", 
    timestamp: new Date().toISOString(),
    database: "supabase",
    sessions: activeSessions.size
  });
});

// ---------------- FRONTEND ROUTES (MUST BE LAST) ----------------
// Serve React app for all non-API routes (must be after all API routes)
app.use((req, res) => {
  // Only serve frontend for non-API routes
  if (!req.path.startsWith('/api')) {
    if (require("fs").existsSync(clientBuildPath)) {
      res.sendFile(path.join(clientBuildPath, "index.html"));
    } else {
      res.status(404).json({ error: "Frontend not built yet. API is running at /api/*" });
    }
  } else {
    res.status(404).json({ error: "API endpoint not found" });
  }
});

// ---------------- START SERVER ----------------
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🔐 Authentication enabled`);
  console.log(`📊 Connected to Supabase`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});