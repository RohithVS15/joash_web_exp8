const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 10000;

// middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// db
mongoose.set("debug", true); // Enable mongoose debug mode
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB Connected");

    // Ensure the `email` index is sparse so multiple documents with no email
    // (null/undefined) won't conflict. Some existing deployments may have a
    // non-sparse unique index on `email` which causes E11000 for null values.
    try {
      const coll = mongoose.connection.collection("users");
      const indexes = await coll.indexes();
      const emailIndex = indexes.find((ix) => {
        // index key can be object like { email: 1 }
        return ix.name === "email_1" || (ix.key && ix.key.email !== undefined);
      });

      if (emailIndex) {
        console.log("Found existing email index:", emailIndex);
        // If the existing index is not sparse, replace it with a sparse unique index
        if (!emailIndex.sparse) {
          console.log(
            "Dropping non-sparse unique email index (will recreate as sparse unique)..."
          );
          try {
            await coll.dropIndex(emailIndex.name || "email_1");
            console.log("Dropped email index successfully");
          } catch (dropErr) {
            console.error("Error dropping email index:", dropErr);
          }
          try {
            await coll.createIndex(
              { email: 1 },
              { unique: true, sparse: true, background: true }
            );
            console.log("Created sparse unique email index");
          } catch (createErr) {
            console.error("Error creating sparse email index:", createErr);
          }
        } else {
          console.log("Email index is already sparse — no action needed");
        }
      } else {
        // No email index exists: create a sparse unique index to avoid future null collisions
        try {
          await coll.createIndex(
            { email: 1 },
            { unique: true, sparse: true, background: true }
          );
          console.log(
            "Created sparse unique email index (none existed before)"
          );
        } catch (createErr) {
          console.error("Error creating sparse email index:", createErr);
        }
      }
    } catch (err) {
      console.error("Error while checking/creating email index:", err);
    }
  })
  .catch((err) => {
    console.error("❌ MongoDB Error:", err.message);
    console.error("Full error:", err);
  });

// routes
app.use("/api/auth", require("./auth.js"));
app.use("/api/items", require("./routes/items.js"));
app.use("/api/stats", require("./routes/stats.js"));

// frontend pages
app.get("/", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html"))
);
app.get("/login", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "login.html"))
);
app.get("/register", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "register.html"))
);

// express 5-safe catch-all (no "*" pattern)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => console.log(`✅ Server Running on port ${PORT}`));
