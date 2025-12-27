const express = require("express");
const router = express.Router();
const Expense = require("../models/Expense");
const { protect } = require("../middleware/auth");

// Apply auth middleware to all routes
router.use(protect);

// ✅ CREATE EXPENSE
router.post("/", async (req, res) => {
  try {
    const { title, amount, category, date } = req.body;

    if (!title || !amount || !category || !date) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const expense = new Expense({
      user: req.user._id,
      title: title.trim(),
      amount: Number(amount),
      category: category.toLowerCase(),
      date: new Date(date),
    });

    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    console.error("Create Error:", err);
    res.status(400).json({ message: err.message });
  }
});

// ✅ GET ALL EXPENSES (for current user only)
router.get("/", async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user._id }).sort({
      date: -1,
    });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ GROUP BY DATE + FILTER + SORT (for current user only)
router.get("/group-by-date", async (req, res) => {
  try {
    const { category, sort } = req.query;

    let filter = { user: req.user._id };
    if (category && category !== "all") {
      filter.category = category.toLowerCase();
    }

    const sortOrder = sort === "oldest" ? 1 : -1;

    const expenses = await Expense.find(filter).sort({ date: sortOrder });

    const grouped = {};

    expenses.forEach((exp) => {
      if (!exp.date) return;

      const dateObj = new Date(exp.date);
      if (isNaN(dateObj)) return;

      const dateKey = dateObj.toISOString().slice(0, 10);

      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(exp);
    });

    res.json(grouped);
  } catch (err) {
    console.error("Group Error:", err);
    res.status(500).json({ message: "Failed to fetch grouped expenses" });
  }
});

// ✅ GET STATISTICS (for current user only)
router.get("/statistics", async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user._id });

    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalCount = expenses.length;

    // Category-wise totals
    const categoryTotals = {};
    expenses.forEach((exp) => {
      const cat = exp.category || "other";
      categoryTotals[cat] = (categoryTotals[cat] || 0) + exp.amount;
    });

    // Monthly totals (last 6 months)
    const monthlyTotals = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = monthDate.toISOString().slice(0, 7); // YYYY-MM
      monthlyTotals[monthKey] = 0;
    }

    expenses.forEach((exp) => {
      if (exp.date) {
        const monthKey = new Date(exp.date).toISOString().slice(0, 7);
        if (monthlyTotals.hasOwnProperty(monthKey)) {
          monthlyTotals[monthKey] += exp.amount;
        }
      }
    });

    res.json({
      totalAmount,
      totalCount,
      categoryTotals,
      monthlyTotals: Object.entries(monthlyTotals).map(([month, amount]) => ({
        month,
        amount,
      })),
    });
  } catch (err) {
    console.error("Statistics Error:", err);
    res.status(500).json({ message: "Failed to fetch statistics" });
  }
});

// ✅ UPDATE EXPENSE (only if user owns it)
router.put("/:id", async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    // Check if expense belongs to user
    if (expense.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      {
        title: req.body.title?.trim(),
        amount: Number(req.body.amount),
        category: req.body.category?.toLowerCase(),
        date: new Date(req.body.date),
      },
      { new: true, runValidators: true }
    );

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ✅ DELETE EXPENSE (only if user owns it)
router.delete("/:id", async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    // Check if expense belongs to user
    if (expense.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: "Expense deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
