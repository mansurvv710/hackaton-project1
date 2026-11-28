import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { memoryStore } from '../config/memoryStore.js';
import { signToken } from '../middleware/authMiddleware.js';

const isDbConnected = () => mongoose.connection.readyState === 1;

function decodeGoogleJwt(token) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Noto\'g\'ri Google ID token formati');
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const json = Buffer.from(base64, 'base64').toString('utf8');
  return JSON.parse(json);
}

// @desc    Yangi foydalanuvchi ro'yxatdan o'tishi
// @route   POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: 'Ism kamida 2 ta belgidan iborat bo\'lishi shart' });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: 'To\'g\'ri email manzili kiriting' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Parol kamida 6 ta belgidan iborat bo\'lishi shart' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 10);

    if (isDbConnected()) {
      const exists = await User.findOne({ email: normalizedEmail });
      if (exists) {
        return res.status(400).json({ error: 'Bu email bilan foydalanuvchi allaqachon ro\'yxatdan o\'tgan' });
      }
      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: role || 'Dispatcher'
      });

      const token = signToken(user);
      return res.status(201).json({
        success: true,
        token,
        user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar }
      });
    }

    // In-Memory Register
    if (memoryStore.users.some(u => u.email === normalizedEmail)) {
      return res.status(400).json({ error: 'Bu email bilan foydalanuvchi allaqachon ro\'yxatdan o\'tgan' });
    }

    const newUser = {
      _id: 'u-' + Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: role || 'Dispatcher',
      avatar: '',
      createdAt: new Date().toISOString()
    };
    memoryStore.users.push(newUser);

    const token = signToken(newUser);
    return res.status(201).json({
      success: true,
      token,
      user: { _id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role, avatar: newUser.avatar }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Ro\'yxatdan o\'tishda xatolik: ' + err.message });
  }
};

// @desc    Email va Parol orqali kirish (JWT)
// @route   POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email va parol kiritilishi shart' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (isDbConnected()) {
      const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
      }
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
      }
      user.lastLoginAt = new Date();
      await user.save();

      const token = signToken(user);
      return res.status(200).json({
        success: true,
        token,
        user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar }
      });
    }

    const user = memoryStore.users.find(u => u.email === normalizedEmail);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
    }
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
    }

    const token = signToken(user);
    return res.status(200).json({
      success: true,
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Kirishda xatolik: ' + err.message });
  }
};

// @desc    Google OAuth ID Token orqali kirish va Backend JWT olish
// @route   POST /api/auth/google
export const googleAuth = async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ error: 'Google credential token yuborilmadi' });
    }

    const payload = decodeGoogleJwt(credential);
    const email = payload.email?.toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Google hisobidan email olinmadi' });
    }

    if (isDbConnected()) {
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name: payload.name || 'Google User',
          email,
          googleId: payload.sub,
          avatar: payload.picture || '',
          role: 'Dispatcher'
        });
      } else {
        user.googleId = payload.sub;
        if (payload.picture) user.avatar = payload.picture;
        user.lastLoginAt = new Date();
        await user.save();
      }

      const token = signToken(user);
      return res.status(200).json({
        success: true,
        token,
        user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar }
      });
    }

    let user = memoryStore.users.find(u => u.email === email);
    if (!user) {
      user = {
        _id: 'u-' + Date.now(),
        name: payload.name || 'Google User',
        email,
        googleId: payload.sub,
        avatar: payload.picture || '',
        role: 'Dispatcher',
        createdAt: new Date().toISOString()
      };
      memoryStore.users.push(user);
    }

    const token = signToken(user);
    return res.status(200).json({
      success: true,
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar }
    });
  } catch (err) {
    return res.status(400).json({ error: 'Google OAuth xatosi: ' + err.message });
  }
};

// @desc    Joriy foydalanuvchi ma'lumotini JWT orqali olish
// @route   GET /api/auth/me
export const getMe = async (req, res) => {
  try {
    if (isDbConnected()) {
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
      return res.status(200).json({ success: true, user });
    }

    const user = memoryStore.users.find(u => u._id === req.user.id);
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    return res.status(200).json({
      success: true,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
