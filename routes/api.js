const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/usermodel");
const Transaction = require("../models/Transactionmodel");
const authenticateToken = require("./middleware");

const router = express.Router();

// ✅ Hardcoded JWT Secret (for testing only)
const JWT_SECRET = "my_super_secret_key";

// =========================
// REGISTER
// =========================
// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    // ⛔️ No manual hash here
    const newUser = await User.create({ name, email, password });

    res.status(201).json({ message: "User registered", userId: newUser._id });
  } catch (err) {
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
});


// =========================
// LOGIN
// =========================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ _id: user._id }, JWT_SECRET, { expiresIn: "1h" });

    res.json({
      token,
      user: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
});

// ADD TRANSACTION (Protected)


router.post('/transactions', authenticateToken, async (req, res) => {
  try {
    const { type, description, amount, date } = req.body;

    const transaction = new Transaction({
      user: req.user._id,
      type,
      description,
      amount,
      date,
    });

    await transaction.save();
    res.status(201).json(transaction);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add transaction', error: err.message });
  }
});


// GET USER TRANSACTIONS (Protected)
router.get('/transactions', authenticateToken, async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user._id }).sort({ date: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch transactions', error: err.message });
  }
});


// DELETE TRANSACTION
router.delete('/transactions/:id', authenticateToken, async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json({ message: 'Transaction deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete transaction', error: err.message });
  }
});


// UPDATE TRANSACTION
router.put('/transactions/:id', authenticateToken, async (req, res) => {
  try {
    const updatedTransaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );

    if (!updatedTransaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json(updatedTransaction);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update transaction', error: err.message });
  }
});


//budget

// GET /api/user-profile
router.get("/user-profile", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("name email monthlyBudget");
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch user", error: err.message });
  }
});
//update budget
// PUT /api/user-budget
router.put("/user-budget", authenticateToken, async (req, res) => {
  const { monthlyBudget } = req.body;
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { monthlyBudget },
      { new: true }
    ).select("monthlyBudget");

    res.json({ message: "Budget updated", budget: user.monthlyBudget });
  } catch (err) {
    res.status(500).json({ message: "Failed to update budget", error: err.message });
  }
});





module.exports = router;
