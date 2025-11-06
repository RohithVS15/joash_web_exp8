const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const router = express.Router();

const User = require("./models/User");
const JWT_SECRET = process.env.JWT_SECRET || "super-secret";

// register
router.post("/register", async (req, res) => {
  try {
    const { username, password, email } = req.body;
    console.log("Registration attempt for username:", username);

    if (!username?.trim() || !password?.trim()) {
      console.log("Registration failed: Missing username or password");
      return res.status(400).json({ message: "Username & password required" });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      console.log("Registration failed: Username already exists");
      return res.status(400).json({ message: "Username taken" });
    }

    if (email) {
      const existingEmail = await User.findOne({ email });
      if (existingEmail) {
        console.log("Registration failed: Email already exists");
        return res.status(400).json({ message: "Email already in use" });
      }
    }

    console.log("Hashing password...");
    const hash = await bcrypt.hash(password, 10);
    console.log("Creating user in database...");
    await User.create({ username, password: hash, email });

    console.log("Registration successful for username:", username);
    res.json({ message: "Registered Successfully ✅" });
  } catch (err) {
    console.error("Registration error:", err);
    console.error("Full error details:", err.stack);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: user._id, username }, JWT_SECRET, {
      expiresIn: "7d",
    });
    res.json({ message: "Login Successful ✅", token, username });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// auth middleware (export for reuse)
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(403).json({ message: "Invalid token" });
    req.user = payload;
    next();
  });
}

module.exports = router;
module.exports.requireAuth = requireAuth;
