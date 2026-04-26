const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bodyParser = require("body-parser");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const axios = require("axios"); // Added for live rates
const cheerio = require("cheerio"); // Added for HTML parsing

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use("/uploads", express.static("public/uploads"));
app.use("/css", express.static("css"));
app.use("/js", express.static("js"));

// Database Setup
const db = new sqlite3.Database("./database.db", (err) => {
  if (err) console.error("Database connection error:", err);
  else console.log("Connected to SQLite database.");
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS Customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT UNIQUE NOT NULL,
        password TEXT DEFAULT '123456',
        identity_proof_type TEXT,
        identity_proof_url TEXT
    )`);
    
  // Add password column to existing Customers table if it doesn't exist
  db.run(`ALTER TABLE Customers ADD COLUMN password TEXT DEFAULT '123456'`, (err) => {
    if (err) {
      // Ignore error if column already exists
    } else {
      console.log("Added password column to existing Customers table.");
    }
  });

  db.run(`ALTER TABLE Customers ADD COLUMN identity_proof_type TEXT`, (err) => {
    if (!err) console.log("Added identity_proof_type column to existing Customers table.");
  });

  db.run(`ALTER TABLE Customers ADD COLUMN identity_proof_url TEXT`, (err) => {
    if (!err) console.log("Added identity_proof_url column to existing Customers table.");
  });

  db.run(`CREATE TABLE IF NOT EXISTS PawnItems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER,
        item_name TEXT NOT NULL,
        metal_type TEXT DEFAULT 'Gold',
        description TEXT,
        weight REAL,
        purity REAL,
        loan_amount REAL,
        interest_rate REAL,
        pawn_date TEXT,
        due_date TEXT,
        status TEXT DEFAULT 'Pending',
        photo_url TEXT,
        FOREIGN KEY (customer_id) REFERENCES Customers(id)
    )`);

  db.run(`ALTER TABLE PawnItems ADD COLUMN metal_type TEXT DEFAULT 'Gold'`, (err) => {
    if (!err) console.log("Added metal_type column to existing PawnItems table.");
  });
});

// Multer for photo uploads
const storage = multer.diskStorage({
  destination: "./public/uploads/",
  filename: (req, file, cb) => {
    cb(null, "item-" + Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// API Routes

// Owner Login
app.post("/login-owner", (req, res) => {
  const { username, password } = req.body;
  if (username === "admin" && password === "admin") {
    res.json({ success: true, user: "owner" });
  } else {
    res.status(401).json({ success: false, message: "Invalid credentials" });
  }
});

// Add Customer
app.post("/add-customer", upload.single("identityProof"), (req, res) => {
  const { name, phone, identityType } = req.body;
  const defaultPassword = "123456";
  const identityProofUrl = req.file ? "/uploads/" + req.file.filename : null;

  db.run(
    "INSERT INTO Customers (name, phone, password, identity_proof_type, identity_proof_url) VALUES (?, ?, ?, ?, ?)",
    [name, phone, defaultPassword, identityType, identityProofUrl],
    function (err) {
      if (err)
        return res.status(400).json({
          success: false,
          message: "Customer already exists or DB error",
        });
      res.json({ success: true, id: this.lastID });
    },
  );
});

// Customer Login
app.post("/login-customer", (req, res) => {
  const { phone, password } = req.body;
  db.get("SELECT * FROM Customers WHERE phone = ? AND password = ?", [phone, password], (err, row) => {
    if (err) return res.status(500).json({ success: false, message: "Server error" });
    if (row) {
      res.json({ success: true, user: "customer" });
    } else {
      res.status(401).json({ success: false, message: "Invalid phone number or password" });
    }
  });
});

// Change Password
app.post("/change-password", (req, res) => {
  const { phone, currentPassword, newPassword } = req.body;
  db.get("SELECT * FROM Customers WHERE phone = ? AND password = ?", [phone, currentPassword], (err, row) => {
    if (err) return res.status(500).json({ success: false, message: "Server error" });
    if (!row) return res.status(401).json({ success: false, message: "Invalid current password" });
    
    db.run("UPDATE Customers SET password = ? WHERE phone = ?", [newPassword, phone], function(err) {
      if (err) return res.status(500).json({ success: false, message: "Server error" });
      res.json({ success: true });
    });
  });
});

// Reset Password
app.post("/reset-password", (req, res) => {
  const { phone, newPassword } = req.body;
  // Verify customer exists before resetting
  db.get("SELECT * FROM Customers WHERE phone = ?", [phone], (err, row) => {
    if (err) return res.status(500).json({ success: false, message: "Server error" });
    if (!row) return res.status(404).json({ success: false, message: "Customer not found. Please check the phone number." });
    
    db.run("UPDATE Customers SET password = ? WHERE phone = ?", [newPassword, phone], function(err) {
      if (err) return res.status(500).json({ success: false, message: "Server error" });
      res.json({ success: true });
    });
  });
});

// Get all customers
app.get("/customers", (req, res) => {
  db.all("SELECT * FROM Customers", [], (err, rows) => {
    if (err) return res.status(500).json({ success: false });
    res.json(rows);
  });
});

// Add Pawn Item
app.post("/add-pawn-item", upload.single("photo"), (req, res) => {
  const {
    customer_id,
    item_name,
    metal_type,
    description,
    weight,
    purity,
    loan_amount,
    interest_rate,
    pawn_date,
    due_date,
  } = req.body;
  const photo_url = req.file ? "/uploads/" + req.file.filename : null;

  db.run(
    `INSERT INTO PawnItems 
        (customer_id, item_name, metal_type, description, weight, purity, loan_amount, interest_rate, pawn_date, due_date, photo_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      customer_id,
      item_name,
      metal_type,
      description,
      weight,
      purity,
      loan_amount,
      interest_rate,
      pawn_date,
      due_date,
      photo_url,
    ],
    function (err) {
      if (err)
        return res.status(500).json({ success: false, message: err.message });
      res.json({ success: true, id: this.lastID });
    },
  );
});

// Get all pawn items (for owner dashboard)
app.get("/pawn-items", (req, res) => {
  const query = `
        SELECT PawnItems.*, Customers.name as customer_name, Customers.phone as customer_phone 
        FROM PawnItems 
        JOIN Customers ON PawnItems.customer_id = Customers.id
        ORDER BY PawnItems.id DESC
    `;
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ success: false });
    res.json(rows);
  });
});

// Get customer items (for mobile dashboard)
app.get("/customer-items/:phone", (req, res) => {
  const phone = req.params.phone;
  const query = `
        SELECT PawnItems.*, Customers.name as customer_name 
        FROM PawnItems 
        JOIN Customers ON PawnItems.customer_id = Customers.id
        WHERE Customers.phone = ?
        ORDER BY PawnItems.id DESC
    `;
  db.all(query, [phone], (err, rows) => {
    if (err) return res.status(500).json({ success: false });
    res.json(rows);
  });
});

// Update Pawn Status
app.post("/update-pawn-status", (req, res) => {
  const { id, status } = req.body;
  db.run(
    "UPDATE PawnItems SET status = ? WHERE id = ?",
    [status, id],
    function (err) {
      if (err) return res.status(500).json({ success: false });
      res.json({ success: true });
    },
  );
});

// Live Metal Rates Endpoint
let cachedRates = { gold: 14950, silver: 239, lastUpdated: 0 }; // Initial fallback rates for 24K Gold and Pure Silver
app.get("/api/metal-rates", async (req, res) => {
  const now = Date.now();
  // Cache for 10 minutes
  if (now - cachedRates.lastUpdated < 600000) {
    return res.json({ success: true, rates: cachedRates, cached: true });
  }

  try {
    const ibjaRes = await axios.get("https://ibjarates.com/", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36",
      },
    });
    const $ = cheerio.load(ibjaRes.data);

    let pureGold = null;
    let silver = null;

    $("table tbody tr").each((i, el) => {
      const rowText = $(el)
        .text()
        .replace(/\s+/g, " ")
        .trim();
      // "Gold 999" is the 24K pure gold indicator
      if (rowText.startsWith("Gold 999 ") || rowText === "Gold 999") { // The exact text is "Gold 999 <price>"
        const parts = rowText.split(" ");
        pureGold = parseFloat(parts[2]) / 10; // Convert from /10g to /g
      }
      if (rowText.startsWith("Silver 999 ") || rowText === "Silver 999") {
        const parts = rowText.split(" ");
        if (parts.length >= 3 && !isNaN(parseFloat(parts[2]))) {
          silver = parseFloat(parts[2]) / 1000; // Convert from /kg to /g
        }
      }
    });

    if (pureGold && silver) {
      cachedRates.gold = parseFloat(pureGold.toFixed(2));
      cachedRates.silver = parseFloat(silver.toFixed(2));
      cachedRates.lastUpdated = now;
      res.json({
        success: true,
        rates: cachedRates,
        cached: false,
        simulated: false,
      });
    } else {
      throw new Error("Could not parse IBJA format");
    }
  } catch (error) {
    console.error("Error fetching live rates from IBJA:", error.message);
    // Return fallback on error
    res.json({ success: true, rates: cachedRates, cached: true, error: true });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
