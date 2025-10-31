// server/index.js - PRODUCTION READY with Supabase
// ⭐ CRITICAL: Load environment variables FIRST
require('dotenv').config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");
const fs = require('fs'); // <--- 1. ADDED: File System module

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
  // We won't exit here, to allow running with local data
}

// 2. MODIFIED: Only create Supabase client if keys are present (for storage/login)
const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey)
  : null;

// Test Supabase connection
if (supabase) {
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
} else {
  console.log('⚠️ Running in local data mode: Supabase is NOT available for asset fetching or updates.');
}

// 3. NEW: Load data from JSON file into memory
let assetData = [];
const localDataPath = path.join(__dirname, "data/final_assets.json");

try {
    const jsonString = fs.readFileSync(localDataPath, 'utf8');
    assetData = JSON.parse(jsonString);
    console.log(`✅ Loaded ${assetData.length} assets from local JSON file.`);
} catch (err) {
    console.error(`❌ ERROR loading local asset data: ${err.message}`);
}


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

// Login endpoint (Still queries Supabase, but only for users)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { userId, password } = req.body;

    if (!userId || !password) {
      return res.status(400).json({ error: "User ID and password are required" });
    }
    
    // Check if Supabase client is available before querying
    if (!supabase) {
      return res.status(503).json({ error: "Database not available for authentication." });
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

// 4. CRITICAL FIX: GET assets from local JSON file (in-memory)
app.get("/api/assets", async (req, res) => {
  try {
    const { building, floor } = req.query;

    let assets = assetData;
    
    // 5. MANUAL FILTERING: Apply filtering in memory
    if (building) {
        // Case-insensitive search
        const buildingLower = building.toLowerCase();
        assets = assets.filter(asset => 
            asset.building && asset.building.toLowerCase().includes(buildingLower)
        );
    }
    if (floor) {
        // Simple case-insensitive match
        const floorLower = floor.toLowerCase();
        assets = assets.filter(asset => 
            asset.floor && asset.floor.toLowerCase() === floorLower
        );
    }

    // Transform data to ensure output keys match front-end expectation 
    // (This assumes the JSON keys are snake_case like the original DB columns)
    const transformedAssets = assets.map(asset => ({
      id: asset.id,
      name: asset.name,
      description: asset.description, 
      room: asset.room,
      building: asset.building,
      floor: asset.floor,
      lat: asset.lat,
      lon: asset.lon,
      type: asset.type,
      status: asset.status,
      condition: asset.condition,
      notes: asset.notes,
      imageUrl: asset.image_url || asset.imageUrl, // Handle both potential key names
      last_updated: asset.last_updated,
    }));

    res.json(transformedAssets);
  } catch (err) {
    console.error("Error reading assets:", err);
    res.status(500).json({ error: "Failed to load assets" });
  }
});

// 6. MODIFIED: Update asset - NOW DUMMY/IN-MEMORY
app.put("/api/assets/:id", async (req, res) => {
  try {
    const assetId = req.params.id;
    const updates = req.body;

    const assetIndex = assetData.findIndex(a => a.id === assetId);

    if (assetIndex === -1) {
      return res.status(404).json({ error: "Asset not found" });
    }

    // Apply updates to the in-memory object (will NOT be persistent)
    const updatedAsset = {
        ...assetData[assetIndex],
        ...updates,
        last_updated: new Date().toISOString(),
    };

    assetData[assetIndex] = updatedAsset;
    
    // Transform back to camelCase for response
    const transformedAsset = {
        ...updatedAsset,
        imageUrl: updatedAsset.image_url || updatedAsset.imageUrl // Use consistent name for response
    };
    
    // Remove database specific keys if present in response
    delete transformedAsset.image_url; 
    delete transformedAsset.created_at;

    console.log(`⚠️ Asset ${assetId} updated in memory (NOT persisted to disk or DB).`);
    res.json(transformedAsset);
  } catch (err) {
    console.error("Error updating asset:", err);
    res.status(500).json({ error: "Failed to update asset" });
  }
});

// 7. MODIFIED: Upload asset image - Requires Supabase, but update is IN-MEMORY only
app.post("/api/assets/:id/upload-image", upload.single("image"), async (req, res) => {
  try {
    const assetId = req.params.id;
    
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }
    
    if (!supabase) {
        return res.status(503).json({ error: "Supabase client required for image upload is missing." });
    }

    const assetIndex = assetData.findIndex(a => a.id === assetId);

    if (assetIndex === -1) {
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

    // Update in-memory data (NOT persisted)
    assetData[assetIndex] = {
        ...assetData[assetIndex],
        imageUrl: imageUrl, // Update the in-memory object
        last_updated: new Date().toISOString(),
    };
    
    console.log(`✅ Image uploaded to storage for asset ${assetId}. Asset data updated IN MEMORY.`);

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
    database: "local_json", // <-- MODIFIED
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
  console.log(`📊 Data Source: Local JSON (in-memory)`); // <-- MODIFIED
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});