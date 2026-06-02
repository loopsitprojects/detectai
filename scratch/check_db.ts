import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

async function checkDb() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "aidetect",
  });

  try {
    // Migration: Add sort_order if it doesn't exist
    try {
      await pool.query("ALTER TABLE challenges ADD COLUMN sort_order INT DEFAULT 0");
      console.log("Migration: Added sort_order column.");
    } catch (err: any) {
      if (err.code === 'ER_DUP_COLUMN_NAME') {
        console.log("Migration: sort_order column already exists.");
      } else {
        throw err;
      }
    }

    const [rows]: any = await pool.query("SELECT * FROM leaderboard ORDER BY created_at DESC LIMIT 5");
    console.log("Last 5 scores in database:");
    console.table(rows);
    
    const [challenges]: any = await pool.query("SELECT * FROM challenges ORDER BY sort_order ASC");
    console.log(`Total challenges in database: ${challenges.length}`);
    console.table(challenges.map((c: any) => ({ id: c.id, title: c.title, order: c.sort_order })));
  } catch (err) {
    console.error("Database check failed:", err);
  } finally {
    await pool.end();
  }
}

checkDb();
