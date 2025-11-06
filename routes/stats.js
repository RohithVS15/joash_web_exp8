const express = require("express");
const router = express.Router();
const Item = require("../models/Item");
const { requireAuth } = require("../auth");

// overall counts per language
router.get("/languages", requireAuth, async (req, res) => {
  const data = await Item.aggregate([
    { $group: { _id: "$language", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  res.json(data);
});

// daily items (last 14 days)
router.get("/daily", requireAuth, async (req, res) => {
  const twoWeeks = new Date();
  twoWeeks.setDate(twoWeeks.getDate() - 14);

  const data = await Item.aggregate([
    { $match: { createdAt: { $gte: twoWeeks } } },
    {
      $group: {
        _id: {
          y: { $year: "$createdAt" },
          m: { $month: "$createdAt" },
          d: { $dayOfMonth: "$createdAt" },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.y": 1, "_id.m": 1, "_id.d": 1 } },
  ]);
  res.json(
    data.map((x) => ({
      date: `${x._id.y}-${String(x._id.m).padStart(2, "0")}-${String(
        x._id.d
      ).padStart(2, "0")}`,
      count: x.count,
    }))
  );
});

// top sources
router.get("/sources", requireAuth, async (req, res) => {
  const data = await Item.aggregate([
    {
      $group: {
        _id: { $ifNull: ["$source", "unknown"] },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);
  res.json(data);
});

module.exports = router;
