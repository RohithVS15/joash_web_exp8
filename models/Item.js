const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    language: { type: String, required: true, trim: true }, // e.g., "en", "hi", "ta"
    source: { type: String, trim: true }, // optional: where it came from (url/app/user)
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Item", itemSchema);
