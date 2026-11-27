const express = require("express");
const cors = require("cors");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Frontend folder (jahan index.html, styles.css, aur script.js rakhe hain)
const frontendDir = path.resolve(__dirname, "..");

app.use(cors());
app.use(express.json());
app.use(express.static(frontendDir));

// UI load karne ke liye home route
app.get("/", (req, res) => {
  res.sendFile(path.join(frontendDir, "index.html"));
});

// SQLite database setup
const dbPath = path.join(__dirname, "database.sqlite");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("SQLite connection error:", err.message);
    return;
  }

  console.log("Connected to SQLite database");

  db.serialize(() => {
    db.run(
      `CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL DEFAULT 'Calculator',
        expression TEXT NOT NULL,
        result TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      (tableErr) => {
        if (tableErr) {
          console.error("Table creation error:", tableErr.message);
        }
      }
    );

    // Purani table mein 'type' column na ho to safe tarike se add karega
    db.run(
      `ALTER TABLE history ADD COLUMN type TEXT NOT NULL DEFAULT 'Calculator'`,
      () => {}
    );
  });
});

// Save calculation / unit / currency history (POST /api/history)
app.post("/api/history", (req, res) => {
  const { type = "Calculator", expression, result } = req.body;

  if (!expression || result === undefined || String(result).trim() === "") {
    return res.status(400).json({
      success: false,
      message: "expression and result are required",
    });
  }

  const cleanType = String(type).trim() || "Calculator";
  const cleanExpression = String(expression).trim();
  const cleanResult = String(result).trim();

  const sql = `
    INSERT INTO history (type, expression, result)
    VALUES (?, ?, ?)
  `;

  db.run(sql, [cleanType, cleanExpression, cleanResult], function (err) {
    if (err) {
      console.error("Insert error:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to save history",
      });
    }

    res.status(201).json({
      success: true,
      message: "History saved",
      id: this.lastID,
      type: cleanType,
      expression: cleanExpression,
      result: cleanResult,
    });
  });
});

// Get all history (GET /api/history)
app.get("/api/history", (req, res) => {
  const sql = `
    SELECT id, type, expression, result, created_at
    FROM history
    ORDER BY id DESC
    LIMIT 100
  `;

  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error("Fetch error:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch history",
      });
    }

    res.status(200).json({
      success: true,
      data: rows,
    });
  });
});

// Delete single history record (DELETE /api/history/:id)
app.delete("/api/history/:id", (req, res) => {
  const { id } = req.params;

  db.run("DELETE FROM history WHERE id = ?", [id], function (err) {
    if (err) {
      console.error("Delete error:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to delete history item",
      });
    }

    res.status(200).json({
      success: true,
      deleted: this.changes,
    });
  });
});

// Clear all history (DELETE /api/history)
app.delete("/api/history", (req, res) => {
  db.run("DELETE FROM history", [], function (err) {
    if (err) {
      console.error("Clear error:", err.message);
      return res.status(500).json({
        success: false,
        message: "Failed to clear history",
      });
    }

    res.status(200).json({
      success: true,
      deleted: this.changes,
    });
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});