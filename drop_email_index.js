require("dotenv").config();
const mongoose = require("mongoose");

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.MONGO_DB || undefined,
    });
    console.log("Connected to MongoDB");
    const coll = mongoose.connection.collection("users");
    const indexes = await coll.indexes();
    console.log("Existing indexes:", indexes);
    const emailIndex = indexes.find(
      (ix) => ix.name === "email_1" || (ix.key && ix.key.email !== undefined)
    );
    if (!emailIndex) {
      console.log(
        "No email index found. Creating sparse unique email index..."
      );
      await coll.createIndex(
        { email: 1 },
        { unique: true, sparse: true, background: true }
      );
      console.log("Created sparse unique email index");
    } else {
      console.log("Found email index:", emailIndex);
      if (!emailIndex.sparse) {
        console.log("Dropping non-sparse email index...");
        await coll.dropIndex(emailIndex.name);
        console.log("Dropped. Recreating as sparse unique index...");
        await coll.createIndex(
          { email: 1 },
          { unique: true, sparse: true, background: true }
        );
        console.log("Recreated sparse unique email index");
      } else {
        console.log("Email index is already sparse. No action taken.");
      }
    }
  } catch (err) {
    console.error("Error in drop_email_index.js:", err);
  } finally {
    await mongoose.disconnect();
  }
}

run();
