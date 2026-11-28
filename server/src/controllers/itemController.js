import mongoose from 'mongoose';
import { Item } from '../models/Item.js';

// Hakaton paytida MongoDB Atlas ulanmagan bo'lsa ham demo to'xtab qolmasligi uchun In-Memory fallback:
let inMemoryItems = [
  {
    _id: 'mock-1',
    title: 'Hakaton loyihasini rejalashtirish',
    description: 'MVP funksiyalari va taqdimot dizaynini tayyorlash',
    category: 'MVP',
    status: 'in-progress',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'mock-2',
    title: 'Pitch taqdimotini tayyorlash',
    description: 'Hakamlar uchun 3 daqiqalik slayd va demo tayyorlash',
    category: 'Presentation',
    status: 'pending',
    createdAt: new Date().toISOString()
  }
];

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Barcha itemlarni olish
// @route   GET /api/items
export const getItems = async (req, res) => {
  try {
    if (isDbConnected()) {
      const items = await Item.find().sort({ createdAt: -1 });
      return res.json({ success: true, count: items.length, source: 'MongoDB', data: items });
    }
    // Fallback: in-memory
    res.json({
      success: true,
      count: inMemoryItems.length,
      source: 'In-Memory (MongoDB ulanmagan)',
      data: inMemoryItems
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Yangi item yaratish
// @route   POST /api/items
export const createItem = async (req, res) => {
  try {
    const { title, description, category, status } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Iltimos, title kiriting' });
    }

    if (isDbConnected()) {
      const newItem = await Item.create({ title, description, category, status });
      return res.status(201).json({ success: true, data: newItem });
    }

    // In-memory fallback
    const mockItem = {
      _id: 'mock-' + Date.now(),
      title,
      description: description || '',
      category: category || 'General',
      status: status || 'pending',
      createdAt: new Date().toISOString()
    };
    inMemoryItems.unshift(mockItem);
    res.status(201).json({ success: true, data: mockItem, source: 'In-Memory' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Itemni o'chirish
// @route   DELETE /api/items/:id
export const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      const item = await Item.findByIdAndDelete(id);
      if (!item) {
        return res.status(404).json({ success: false, message: 'Topilmadi' });
      }
      return res.json({ success: true, message: 'O\'chirildi', data: item });
    }

    inMemoryItems = inMemoryItems.filter(item => item._id !== id);
    res.json({ success: true, message: 'O\'chirildi (In-Memory)', id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
