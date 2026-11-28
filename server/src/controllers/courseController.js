import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Lesson } from '../models/Lesson.js';

// In-Memory Fallback (Hakaton paytida Atlas ulanishi uzilsa ham demo 100% ishlashi uchun)
let inMemoryCourses = [
  {
    _id: 'c-101',
    title: 'Full-Stack JavaScript & React Asoslari',
    description: 'Noldan professional darajagacha React, Node.js va MongoDB orqali to\'liq veb ilovalar yaratish.',
    instructor: 'Ne\'matulloh Mansurov',
    category: 'Dasturlash',
    level: 'Boshlang\'ich',
    price: 450000,
    maxStudents: 30,
    enrolledCount: 28,
    rating: 4.9,
    createdAt: new Date().toISOString()
  },
  {
    _id: 'c-102',
    title: 'Zamonaviy UI/UX Dizayn va Figma',
    description: 'Foydalanuvchi interfeyslari, dizayn tizimlari va interaktiv prototiplar tayyorlash.',
    instructor: 'Akmal Sobirov',
    category: 'Dizayn',
    level: 'O\'rta',
    price: 350000,
    maxStudents: 20,
    enrolledCount: 20, // To'lgan kurs namunasi (Biznes qoidani tekshirish uchun)
    rating: 4.8,
    createdAt: new Date().toISOString()
  },
  {
    _id: 'c-103',
    title: 'Python va Sun\'iy Intellekt (AI) Praktikumi',
    description: 'Machine Learning, OpenAI/Gemini API integratsiyalari va ma\'lumotlar tahlili.',
    instructor: 'Sardorbek Alimov',
    category: 'Data Science',
    level: 'Yuqori',
    price: 600000,
    maxStudents: 25,
    enrolledCount: 14,
    rating: 5.0,
    createdAt: new Date().toISOString()
  }
];

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Barcha kurslar (Qidiruv va Filter)
// @route   GET /api/courses?search=...&category=...&level=...
export const getCourses = async (req, res) => {
  try {
    const { search, category, level } = req.query;

    if (isDbConnected()) {
      let query = {};
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { instructor: { $regex: search, $options: 'i' } }
        ];
      }
      if (category && category !== 'Hammasi') {
        query.category = category;
      }
      if (level && level !== 'Hammasi') {
        query.level = level;
      }

      const courses = await Course.find(query).sort({ createdAt: -1 });
      return res.status(200).json({ success: true, count: courses.length, data: courses });
    }

    // In-memory filter
    let filtered = [...inMemoryCourses];
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(
        c => c.title.toLowerCase().includes(s) ||
             c.description.toLowerCase().includes(s) ||
             c.instructor.toLowerCase().includes(s)
      );
    }
    if (category && category !== 'Hammasi') {
      filtered = filtered.filter(c => c.category === category);
    }
    if (level && level !== 'Hammasi') {
      filtered = filtered.filter(c => c.level === level);
    }

    return res.status(200).json({ success: true, count: filtered.length, data: filtered });
  } catch (err) {
    return res.status(500).json({ error: 'Serverda xatolik: ' + err.message });
  }
};

// @desc    Yagona kurs
// @route   GET /api/courses/:id
export const getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Kurs ID formati noto\'g\'ri' });
      }
      const course = await Course.findById(id);
      if (!course) {
        return res.status(404).json({ error: 'Kurs topilmadi' });
      }
      return res.status(200).json({ success: true, data: course });
    }

    const course = inMemoryCourses.find(c => c._id === id);
    if (!course) {
      return res.status(404).json({ error: 'Kurs topilmadi' });
    }
    return res.status(200).json({ success: true, data: course });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// @desc    Yangi kurs yaratish (Server validation bilan)
// @route   POST /api/courses
export const createCourse = async (req, res) => {
  try {
    const { title, description, instructor, category, level, price, maxStudents } = req.body;

    // Server Validation
    if (!title || title.trim().length < 3) {
      return res.status(400).json({ error: 'Kurs sarlavhasi kamida 3 ta belgidan iborat bo\'lishi shart' });
    }
    if (!description || description.trim().length < 5) {
      return res.status(400).json({ error: 'Kurs tavsifi kamida 5 ta belgidan iborat bo\'lishi shart' });
    }
    if (!instructor || instructor.trim().length < 2) {
      return res.status(400).json({ error: 'O\'qituvchi ismi kamida 2 ta belgidan iborat bo\'lishi shart' });
    }
    if (price === undefined || isNaN(price) || Number(price) < 0) {
      return res.status(400).json({ error: 'Kurs narxi to\'g\'ri kiritilishi shart va manfiy bo\'lolmaydi' });
    }
    if (maxStudents !== undefined && (isNaN(maxStudents) || Number(maxStudents) < 1)) {
      return res.status(400).json({ error: 'Maksimal o\'rinlar soni kamida 1 ta bo\'lishi shart' });
    }

    const courseData = {
      title: title.trim(),
      description: description.trim(),
      instructor: instructor.trim(),
      category: category || 'Dasturlash',
      level: level || 'Boshlang\'ich',
      price: Number(price),
      maxStudents: maxStudents ? Number(maxStudents) : 25,
      enrolledCount: 0,
      rating: 5.0
    };

    if (isDbConnected()) {
      const created = await Course.create(courseData);
      return res.status(201).json({ success: true, data: created });
    }

    const mockCreated = {
      _id: 'c-' + Date.now(),
      ...courseData,
      createdAt: new Date().toISOString()
    };
    inMemoryCourses.unshift(mockCreated);
    return res.status(201).json({ success: true, data: mockCreated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    BIZNES QOIDA: Talabani kursga yozdirish (O'rinlar soni cheklangan)
// @route   POST /api/courses/:id/enroll
export const enrollCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz kurs ID' });
      }
      const course = await Course.findById(id);
      if (!course) {
        return res.status(404).json({ error: 'Kurs topilmadi' });
      }

      // BIZNES QOIDA TEKSHIRUVI:
      if (course.enrolledCount >= course.maxStudents) {
        return res.status(400).json({
          error: `Kechirasiz, ushbu kurs uchun qabul to'xtatilgan! Barcha ${course.maxStudents} ta o'rin to'lgan.`
        });
      }

      course.enrolledCount += 1;
      await course.save();

      return res.status(200).json({
        success: true,
        message: 'Tabriklaymiz, siz kursga muvaffaqiyatli yozildingiz!',
        data: course
      });
    }

    // In-memory enrollment
    const course = inMemoryCourses.find(c => c._id === id);
    if (!course) {
      return res.status(404).json({ error: 'Kurs topilmadi' });
    }

    if (course.enrolledCount >= course.maxStudents) {
      return res.status(400).json({
        error: `Kechirasiz, ushbu kurs uchun qabul to'xtatilgan! Barcha ${course.maxStudents} ta o'rin to'lgan.`
      });
    }

    course.enrolledCount += 1;
    return res.status(200).json({
      success: true,
      message: 'Tabriklaymiz, siz kursga muvaffaqiyatli yozildingiz!',
      data: course
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// @desc    Kursni yangilash
// @route   PUT /api/courses/:id
export const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, instructor, category, level, price, maxStudents } = req.body;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz kurs ID' });
      }
      const updated = await Course.findByIdAndUpdate(
        id,
        { title, description, instructor, category, level, price, maxStudents },
        { new: true, runValidators: true }
      );
      if (!updated) {
        return res.status(404).json({ error: 'Kurs topilmadi' });
      }
      return res.status(200).json({ success: true, data: updated });
    }

    const index = inMemoryCourses.findIndex(c => c._id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Kurs topilmadi' });
    }

    inMemoryCourses[index] = {
      ...inMemoryCourses[index],
      title: title || inMemoryCourses[index].title,
      description: description || inMemoryCourses[index].description,
      instructor: instructor || inMemoryCourses[index].instructor,
      category: category || inMemoryCourses[index].category,
      level: level || inMemoryCourses[index].level,
      price: price !== undefined ? Number(price) : inMemoryCourses[index].price,
      maxStudents: maxStudents !== undefined ? Number(maxStudents) : inMemoryCourses[index].maxStudents
    };

    return res.status(200).json({ success: true, data: inMemoryCourses[index] });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Kursni o'chirish (bog'langan darslari bilan)
// @route   DELETE /api/courses/:id
export const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz kurs ID' });
      }
      const deleted = await Course.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Kurs topilmadi' });
      }
      await Lesson.deleteMany({ courseId: id });
      return res.status(200).json({ success: true, message: 'Kurs va darslar muvaffaqiyatli o\'chirildi', id });
    }

    const index = inMemoryCourses.findIndex(c => c._id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Kurs topilmadi' });
    }
    inMemoryCourses.splice(index, 1);
    return res.status(200).json({ success: true, message: 'Kurs o\'chirildi (In-Memory)', id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// @desc    Qo'shimcha Innovatsion Imkoniyat: Platforma umumiy statistikasi
// @route   GET /api/courses/stats/summary
export const getPlatformStats = async (req, res) => {
  try {
    if (isDbConnected()) {
      const totalCourses = await Course.countDocuments();
      const totalLessons = await Lesson.countDocuments();
      const courses = await Course.find();
      const totalStudents = courses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
      const totalRevenue = courses.reduce((sum, c) => sum + ((c.enrolledCount || 0) * (c.price || 0)), 0);

      return res.status(200).json({
        success: true,
        data: {
          totalCourses,
          totalLessons,
          totalStudents,
          totalRevenue,
          averageRating: 4.9
        }
      });
    }

    const totalCourses = inMemoryCourses.length;
    const totalLessons = 3;
    const totalStudents = inMemoryCourses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
    const totalRevenue = inMemoryCourses.reduce((sum, c) => sum + ((c.enrolledCount || 0) * (c.price || 0)), 0);

    return res.status(200).json({
      success: true,
      data: {
        totalCourses,
        totalLessons,
        totalStudents,
        totalRevenue,
        averageRating: 4.9
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
