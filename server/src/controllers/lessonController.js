import mongoose from 'mongoose';
import { Lesson } from '../models/Lesson.js';
import { Course } from '../models/Course.js';

// In-Memory Lessons Fallback
let inMemoryLessons = [
  {
    _id: 'l-201',
    courseId: 'c-101',
    title: '1-Dars: Node.js arxitekturasi va Event Loop',
    durationMinutes: 25,
    content: 'Node.js qanday ishlaydi? Single-thread va asynchronous I/O mohiyati.',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    isCompleted: true,
    createdAt: new Date().toISOString()
  },
  {
    _id: 'l-202',
    courseId: 'c-101',
    title: '2-Dars: Express.js REST API va Middleware',
    durationMinutes: 35,
    content: 'Express frameworki yordamida CRUD endpointlari va xatoliklarni qayta ishlash.',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    isCompleted: false,
    createdAt: new Date().toISOString()
  },
  {
    _id: 'l-203',
    courseId: 'c-102',
    title: '1-Dars: Figma Auto-layout va Komponentlar',
    durationMinutes: 30,
    content: 'Dizayn tizimlarini yaratish va Auto-layout yordamida moslashuvchan UI tuzish.',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    isCompleted: false,
    createdAt: new Date().toISOString()
  }
];

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Berilgan kursga tegishli darslarni olish (Bog'langan ma'lumot)
// @route   GET /api/courses/:courseId/lessons
export const getLessonsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ error: 'Kurs ID formati noto\'g\'ri' });
      }
      const lessons = await Lesson.find({ courseId }).sort({ createdAt: 1 });
      return res.status(200).json({ success: true, count: lessons.length, data: lessons });
    }

    const lessons = inMemoryLessons.filter(l => l.courseId === courseId);
    return res.status(200).json({ success: true, count: lessons.length, data: lessons });
  } catch (err) {
    return res.status(500).json({ error: 'Server xatosi: ' + err.message });
  }
};

// @desc    Yangi dars qo'shish
// @route   POST /api/lessons
export const createLesson = async (req, res) => {
  try {
    const { courseId, title, durationMinutes, content, videoUrl } = req.body;

    // Server-side validation
    if (!courseId) {
      return res.status(400).json({ error: 'Dars qaysi kursga tegishli ekani (courseId) ko\'rsatilishi shart' });
    }
    if (!title || title.trim().length < 2) {
      return res.status(400).json({ error: 'Dars mavzusi kamida 2 ta belgidan iborat bo\'lishi shart' });
    }
    if (!durationMinutes || isNaN(durationMinutes) || Number(durationMinutes) < 1) {
      return res.status(400).json({ error: 'Dars davomiyligi kamida 1 daqiqa bo\'lishi kerak' });
    }

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ error: 'Yaroqsiz kurs ID' });
      }
      const courseExists = await Course.findById(courseId);
      if (!courseExists) {
        return res.status(404).json({ error: 'Bunday kurs mavjud emas' });
      }

      const newLesson = await Lesson.create({
        courseId,
        title: title.trim(),
        durationMinutes: Number(durationMinutes),
        content: content || 'Amaliy dars',
        videoUrl: videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ'
      });
      return res.status(201).json({ success: true, data: newLesson });
    }

    const newLesson = {
      _id: 'l-' + Date.now(),
      courseId,
      title: title.trim(),
      durationMinutes: Number(durationMinutes),
      content: content || 'Amaliy dars',
      videoUrl: videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      isCompleted: false,
      createdAt: new Date().toISOString()
    };
    inMemoryLessons.push(newLesson);
    return res.status(201).json({ success: true, data: newLesson });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Dars holatini o'zgartirish yoki yangilash
// @route   PUT /api/lessons/:id
export const updateLesson = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, durationMinutes, content, isCompleted } = req.body;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz dars ID' });
      }
      const updated = await Lesson.findByIdAndUpdate(
        id,
        { title, durationMinutes, content, isCompleted },
        { new: true, runValidators: true }
      );
      if (!updated) {
        return res.status(404).json({ error: 'Dars topilmadi' });
      }
      return res.status(200).json({ success: true, data: updated });
    }

    const index = inMemoryLessons.findIndex(l => l._id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Dars topilmadi' });
    }

    inMemoryLessons[index] = {
      ...inMemoryLessons[index],
      title: title || inMemoryLessons[index].title,
      durationMinutes: durationMinutes !== undefined ? Number(durationMinutes) : inMemoryLessons[index].durationMinutes,
      content: content || inMemoryLessons[index].content,
      isCompleted: isCompleted !== undefined ? isCompleted : inMemoryLessons[index].isCompleted
    };

    return res.status(200).json({ success: true, data: inMemoryLessons[index] });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Darsni o'chirish
// @route   DELETE /api/lessons/:id
export const deleteLesson = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz dars ID' });
      }
      const deleted = await Lesson.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Dars topilmadi' });
      }
      return res.status(200).json({ success: true, message: 'Dars o\'chirildi', id });
    }

    const index = inMemoryLessons.findIndex(l => l._id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Dars topilmadi' });
    }
    inMemoryLessons.splice(index, 1);
    return res.status(200).json({ success: true, message: 'Dars o\'chirildi', id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
