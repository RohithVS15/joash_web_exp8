const express = require("express");
const router = express.Router();
const Item = require("../models/Item");
const { requireAuth } = require("../auth");

// list items (optional filter by language ?lang=hi)
router.get("/", requireAuth, async (req, res) => {
  const { lang } = req.query;
  const q = lang ? { language: lang } : {};
  const items = await Item.find(q).sort({ createdAt: -1 });
  res.json(items);
});

// create item
router.post("/", requireAuth, async (req, res) => {
  const { text, language, source } = req.body;
  if (!text?.trim() || !language?.trim())
    return res.status(400).json({ message: "text & language required" });

  await Item.create({
    text,
    language,
    source: source || "",
    createdBy: req.user.id,
  });

  res.json({ message: "Item added ✅" });
});

// delete item
router.delete("/:id", requireAuth, async (req, res) => {
  await Item.findByIdAndDelete(req.params.id);
  res.json({ message: "Item deleted ✅" });
});

module.exports = router;
