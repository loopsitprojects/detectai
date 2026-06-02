import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MySQL Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "123",
  database: process.env.DB_NAME || "aidetect",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Configure Multer for local uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `video-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({ 
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// --- Password helpers (Bcrypt) ---
function hashPassword(password: string): string {
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(password, salt);
}
 
function verifyPassword(password: string, stored: string): boolean {
  return bcrypt.compareSync(password, stored);
}

// Initialize database
async function initDb() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS leaderboard (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50),
        score INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS challenges (
        id INT AUTO_INCREMENT PRIMARY KEY,
        video_url TEXT NOT NULL,
        is_ai TINYINT(1) NOT NULL,
        confidence DOUBLE NOT NULL,
        analysis TEXT,
        title VARCHAR(255),
        sort_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Settings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        setting_key VARCHAR(255) NOT NULL UNIQUE,
        setting_value TEXT NOT NULL
      );
    `);

    // Admins table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Admin seeding removed as per request. Admin accounts must be managed directly in the DB or via the Admin panel.

    // Seed default settings if empty
    const [settingRows]: any = await pool.query("SELECT COUNT(*) as count FROM settings");
    if (settingRows[0].count === 0) {
      const defaults = [
        ["promo_image_1", "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=800"],
        ["promo_label_1", "Digital Resurrection"],
        ["promo_head_1", "The AI that fooled you can **automate your sales** while you sleep."],
        ["promo_image_2", "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&q=80&w=800"],
        ["promo_label_2", "Creative Evolution"],
        ["promo_head_2", "Stop competing with AI. Use it to **multiply your output** by 10x."],
        ["promo_image_3", "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800"],
        ["promo_label_3", "Synthetic Scalability"],
        ["promo_head_3", "Your brand deserves **indistinguishable AI realism** to captivate users."],
        ["promo_image_4", "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&q=80&w=800"],
        ["promo_label_4", "Elite Intelligence"],
        ["promo_head_4", "Master the synthetic era with **custom-trained AI models** for your brand."]
      ];
      for (const [key, val] of defaults) {
        await pool.query("INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)", [key, val]);
      }
      console.log("Marketing settings seeded.");
    }

    // Migration check: Ensure email and phone columns exist in leaderboard
    try {
      const [emailCol]: any = await pool.query("SHOW COLUMNS FROM leaderboard LIKE 'email'");
      if (emailCol.length === 0) {
        console.log("Migration: Adding missing 'email' column to leaderboard...");
        await pool.query("ALTER TABLE leaderboard ADD COLUMN email VARCHAR(255) AFTER username");
      }
      const [phoneCol]: any = await pool.query("SHOW COLUMNS FROM leaderboard LIKE 'phone'");
      if (phoneCol.length === 0) {
        console.log("Migration: Adding missing 'phone' column to leaderboard...");
        await pool.query("ALTER TABLE leaderboard ADD COLUMN phone VARCHAR(50) AFTER email");
      }
    } catch (err) {
      console.warn("Leaderboard migration check skipped.");
    }

    // Migration check: Ensure sort_order column exists for users with older DBs
    try {
      const [columns]: any = await pool.query("SHOW COLUMNS FROM challenges LIKE 'sort_order'");
      if (columns.length === 0) {
        console.log("Migration: Adding missing 'sort_order' column...");
        await pool.query("ALTER TABLE challenges ADD COLUMN sort_order INT DEFAULT 0");
      }
    } catch (err) {
      console.warn("Migration check skipped (table might not exist yet).");
    }

    // Seed initial challenges if empty
    const [rows]: any = await pool.query("SELECT COUNT(*) as count FROM challenges");
    if (rows[0].count === 0) {
      const starterChallenges = [
        {
          video_url: "https://vjs.zencdn.net/v/oceans.mp4",
          is_ai: 0,
          title: "Marine Biome Scan",
          analysis: "Authentic high-definition footage. The fluid dynamics of the water and light refraction follow precise physical laws."
        },
        {
          video_url: "https://cdn.openai.com/sora/videos/tokyo-walk.mp4",
          is_ai: 1,
          title: "Urban Simulation",
          analysis: "Generated by AI (Sora). Observe the reflections on the wet pavement; while impressive, they occasionally exhibit slight temporal instability."
        },
        {
          video_url: "https://cdn.openai.com/sora/videos/train-window.mp4",
          is_ai: 1,
          title: "Kinetic Landscape",
          analysis: "AI synthetic media. Note the 'hallucinated' details in the passing landscape that don't perfectly correspond to the window frame reflections."
        },
        {
          video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
          is_ai: 0,
          title: "Biological Macro",
          analysis: "Real-world botanical footage. The chaotic but structured movement of petals in the wind indicates an organic origin."
        },
        {
          video_url: "https://cdn.openai.com/sora/videos/monster-birthday.mp4",
          is_ai: 1,
          title: "Synthetic Animation",
          analysis: "AI-generated. While the lighting is convincing, the fur simulation and object interactions (like the plate) show classic diffusion artifacts."
        },
        {
          video_url: "https://www.w3schools.com/html/mov_bbb.mp4",
          is_ai: 0,
          title: "Pre-Rendered CGI",
          analysis: "Traditionally animated 3D CGI. Unlike AI, this follows deterministic keyframe logic and lacks generative 'shimmer'."
        },
        {
          video_url: "https://cdn.openai.com/sora/videos/zen-garden.mp4",
          is_ai: 1,
          title: "Dall-E Motion Study",
          analysis: "AI generated Zen garden. The sand patterns exhibit a recursive, slightly unnatural symmetry common in latent space generation."
        },
        {
          video_url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
          is_ai: 0,
          title: "Dynamic Action",
          analysis: "Authentic cinematic capture. The high-speed particles and lighting changes are perfectly synced with the camera sensor's capture rate."
        },
        {
          video_url: "https://cdn.openai.com/sora/videos/california-gold-rush.mp4",
          is_ai: 1,
          title: "Historical Reimagining",
          analysis: "AI synthetic media. The faces in the crowd often fail to maintain consistent geometry when turning away from the camera."
        },
        {
          video_url: "https://www.w3schools.com/html/horse.mp4",
          is_ai: 0,
          title: "Orbital Mechanics",
          analysis: "Standard educational footage. The mechanical movement and simple lighting environment are typical of authentic, unprocessed video."
        }
      ];

      for (let i = 0; i < starterChallenges.length; i++) {
        const c = starterChallenges[i];
        await pool.query(
          "INSERT INTO challenges (video_url, is_ai, confidence, analysis, title, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
          [c.video_url, c.is_ai, 100, c.analysis, c.title, i]
        );
      }
      console.log("Database seeded with starter challenges.");
    }
  } catch (err) {
    console.error("Database initialization error:", err);
  }
}

async function startServer() {
  console.log("Starting detection protocol...");
  
  try {
    await initDb();
    console.log("Database initialized successfully.");
  } catch (dbErr) {
    console.error("CRITICAL: Database initialization failed!");
    console.error(dbErr);
    // Don't exit yet, try to start the web server anyway
  }
  
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));

  // --- Auth (DB-backed) ---
  const SESSION_TOKEN = randomUUID(); // per-process token, rotates on restart

  // Middleware to protect admin-only routes
  const requireAdmin = (req: any, res: any, next: any) => {
    const token = req.headers["x-admin-token"];
    if (token === SESSION_TOKEN) return next();
    return res.status(401).json({ error: "Unauthorized" });
  };

  app.post("/api/auth/login", async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ success: false, error: "Missing credentials" });
    try {
      const [rows]: any = await pool.query(
        "SELECT password_hash FROM admins WHERE username = ? LIMIT 1",
        [username]
      );
      if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
        return res.status(401).json({ success: false, error: "Invalid credentials" });
      }
      return res.json({ success: true, token: SESSION_TOKEN });
    } catch (err) {
      return res.status(500).json({ success: false, error: "Server error" });
    }
  });

  app.get("/api/auth/verify", (req, res) => {
    const token = req.headers["x-admin-token"];
    if (token === SESSION_TOKEN) return res.json({ valid: true });
    return res.status(401).json({ valid: false });
  });

  // --- Admin user management (protected) ---
  app.get("/api/admins", requireAdmin, async (req, res) => {
    try {
      const [rows] = await pool.query(
        "SELECT id, username, created_at FROM admins ORDER BY created_at ASC"
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch admins" });
    }
  });

  app.post("/api/admins", requireAdmin, async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: "Username and password are required" });
    if (password.length < 6)
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    try {
      await pool.query(
        "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
        [username.trim(), hashPassword(password)]
      );
      res.json({ success: true });
    } catch (err: any) {
      if (err.code === "ER_DUP_ENTRY")
        return res.status(409).json({ error: `Username '${username}' already exists` });
      res.status(500).json({ error: "Failed to create admin" });
    }
  });

  app.delete("/api/admins/:id", requireAdmin, async (req, res) => {
    const { id } = req.params;
    try {
      // Prevent deleting the last admin
      const [countRows]: any = await pool.query("SELECT COUNT(*) as count FROM admins");
      if (countRows[0].count <= 1)
        return res.status(400).json({ error: "Cannot delete the last admin account" });
      await pool.query("DELETE FROM admins WHERE id = ?", [id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete admin" });
    }
  });

  app.post("/api/upload", upload.any(), (req: any, res) => {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const fileUrl = `/uploads/${req.files[0].filename}`;
    res.json({ url: fileUrl });
  });

  app.get("/api/leaderboard", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM leaderboard ORDER BY score DESC LIMIT 10");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  app.post("/api/score", async (req, res) => {
    const { username, email, phone, score } = req.body;
    if (!username || score === undefined) {
      return res.status(400).json({ error: "Username and score are required" });
    }
    try {
      await pool.query(
        "INSERT INTO leaderboard (username, email, phone, score) VALUES (?, ?, ?, ?)",
        [username, email || null, phone || null, score]
      );
      res.json({ success: true });
    } catch (err) {
      console.error("Failed to save score:", err);
      res.status(500).json({ error: "Failed to save score" });
    }
  });

  app.get("/api/settings", async (req, res) => {
    try {
      const [rows]: any = await pool.query("SELECT setting_key, setting_value FROM settings");
      const settings: Record<string, string> = {};
      rows.forEach((row: any) => {
        settings[row.setting_key] = row.setting_value;
      });
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.post("/api/settings", async (req, res) => {
    const data = req.body;
    try {
      for (const [key, value] of Object.entries(data)) {
        await pool.query(
          "INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?",
          [key, value, value]
        );
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  app.get("/api/challenges", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM challenges ORDER BY sort_order ASC, created_at DESC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch challenges" });
    }
  });

  app.post("/api/challenges", async (req, res) => {
    const { video_url, is_ai, confidence, analysis, title } = req.body;
    if (!video_url || title === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    try {
      // Get max sort_order to append to the end
      const [maxRows]: any = await pool.query("SELECT MAX(sort_order) as maxOrder FROM challenges");
      const nextOrder = (maxRows[0].maxOrder || 0) + 1;

      await pool.query(
        "INSERT INTO challenges (video_url, is_ai, confidence, analysis, title, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
        [video_url, is_ai ? 1 : 0, confidence || 100, analysis || "", title, nextOrder]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to create challenge" });
    }
  });

  app.delete("/api/challenges/:id", async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM challenges WHERE id = ?", [id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete challenge" });
    }
  });

  app.put("/api/challenges/:id", async (req, res) => {
    const { id } = req.params;
    const { video_url, is_ai, confidence, analysis, title } = req.body;
    if (!video_url || title === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    try {
      await pool.query(
        "UPDATE challenges SET video_url = ?, is_ai = ?, confidence = ?, analysis = ?, title = ? WHERE id = ?",
        [video_url, is_ai ? 1 : 0, confidence !== undefined ? confidence : 100, analysis || "", title, id]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to update challenge" });
    }
  });


  app.post("/api/challenges/reorder", async (req, res) => {
    const { order } = req.body; 
    if (!Array.isArray(order)) {
      return res.status(400).json({ error: "Order must be an array" });
    }

    try {
      const queries = order.map(item => 
        pool.query("UPDATE challenges SET sort_order = ? WHERE id = ?", [item.sort_order, item.id])
      );
      await Promise.all(queries);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to update order" });
    }
  });

  app.post("/api/analyze", async (req, res) => {
    const { videoUrl } = req.body;
    if (!videoUrl) {
      return res.status(400).json({ error: "Video URL is required" });
    }

    try {
      const { analyzeVideo } = await import("./src/lib/gemini");
      
      // Use a more robust fetch approach for Node compatibility
      const videoResponse = await (global as any).fetch(videoUrl);
      if (!videoResponse.ok) {
        throw new Error(`Failed to fetch video: ${videoResponse.statusText}`);
      }
      
      const arrayBuffer = await videoResponse.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64 = buffer.toString("base64");
      const mimeType = videoResponse.headers.get("content-type") || "video/mp4";

      const result = await analyzeVideo(base64, mimeType);
      res.json(result);
    } catch (err: any) {
      console.error("Analysis Endpoint Error:", err);
      res.status(500).json({ error: err.message || "Failed to analyze video" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    try {
      console.log("Initializing Vite HMR engine...");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      console.log("Vite middleware attached.");

      // Redirect root to base path in dev
      app.get("/", (req, res) => res.redirect("/detectai/"));
    } catch (viteErr) {
      console.error("CRITICAL: Vite initialization failed!");
      console.error(viteErr);
    }
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 SERVER READY: http://localhost:${PORT}`);
    console.log("Monitoring for sequence updates...\n");
  });
}

startServer().catch(err => {
  console.error("FATAL: Server failed to start!");
  console.error(err);
});
