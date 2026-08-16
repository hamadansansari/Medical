const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// ----------------------------------------------------
// 1. MongoDB Connection
// ----------------------------------------------------
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/ansari_medical_store')
  .then(() => console.log('✅ MongoDB Connected Successfully'))
  .catch((err) => console.error('❌ MongoDB Connection Error:', err));

// ----------------------------------------------------
// 2. Mongoose Schemas & Models
// ----------------------------------------------------

// User Schema (Login ke liye)
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

// Medicine Schema (Rates & Stock ke liye)
const medicineSchema = new mongoose.Schema({
  name: { type: String, required: true },
  formula: { type: String, required: true },
  category: { type: String, required: true },
  rate: { type: Number, required: true },
  unit: { type: String, default: 'Per Strip' },
  icon: { type: String, default: '💊' }
});

const User = mongoose.model('User', userSchema);
const Medicine = mongoose.model('Medicine', medicineSchema);

// ----------------------------------------------------
// 3. Initial Seed Data (Aapki Default Medicines)
// ----------------------------------------------------
const seedDatabase = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const hashedPassword = await bcrypt.hash('123', 10);
      await User.create({ username: 'ansari', password: hashedPassword });
      console.log('👤 Default Admin User Created (Username: ansari, Password: 123)');
    }

    const medCount = await Medicine.countDocuments();
    if (medCount === 0) {
      const initialMedicines = [
        { name: "Panadol Extra 500mg", formula: "Paracetamol + Caffeine", category: "Bukhar & Sar Dard", rate: 35, unit: "Per Strip (10 Tabs)", icon: "💊" },
        { name: "Brufen 400mg", formula: "Ibuprofen", category: "Jism Dard", rate: 45, unit: "Per Strip (10 Tabs)", icon: "💊" },
        { name: "Brufen Syrup 120ml", formula: "Ibuprofen 100mg/5ml", category: "Bachon Ka Syrup", rate: 135, unit: "Per Bottle", icon: "🍾" },
        { name: "Rigix 10mg", formula: "Cetirizine HCI", category: "Allergy", rate: 160, unit: "Per Box (10 Tabs)", icon: "💊" },
        { name: "Augmentin 625mg", formula: "Co-Amoxiclav", category: "Antibiotic", rate: 420, unit: "Per Pack (6 Tabs)", icon: "💊" },
        { name: "Arinac Forte", formula: "Ibuprofen + Pseudoephedrine", category: "Nazla & Zukham", rate: 110, unit: "Per Strip (10 Tabs)", icon: "💊" }
      ];
      await Medicine.insertMany(initialMedicines);
      console.log('💊 Default Medicines Inserted');
    }
  } catch (err) {
    console.error('Seed Error:', err);
  }
};
seedDatabase();

// ----------------------------------------------------
// 4. API Routes
// ----------------------------------------------------

// A. Login Route
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'Galat Username ya Password!' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Galat Username ya Password!' });
    }

    // Generate JWT Token
    const token = jwt.sign({ userId: user._id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.json({ message: 'Login Kamyab!', token, username: user.username });
  } catch (err) {
    res.status(500).json({ message: 'Server Error', error: err.message });
  }
});

// B. Get All Medicines & Rates Route
app.get('/api/medicines', async (req, res) => {
  try {
    const medicines = await Medicine.find();
    res.json(medicines);
  } catch (err) {
    res.status(500).json({ message: 'Server Error', error: err.message });
  }
});

// C. Update Medicine Rate Route
app.put('/api/medicines/:id/rate', async (req, res) => {
  const { id } = req.params;
  const { rate } = req.body;

  try {
    const updatedMed = await Medicine.findByIdAndUpdate(
      id,
      { rate: parseFloat(rate) },
      { new: true }
    );

    if (!updatedMed) {
      return res.status(404).json({ message: 'Dawai nahi mili!' });
    }

    res.json({ message: 'Rate Update Ho Gaya!', medicine: updatedMed });
  } catch (err) {
    res.status(500).json({ message: 'Server Error', error: err.message });
  }
});

// ----------------------------------------------------
// 5. Start Server
// ----------------------------------------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Ansari Medical Store Backend Running on http://localhost:${PORT}`);
});