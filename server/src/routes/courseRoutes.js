import express from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollCourse,
  getPlatformStats
} from '../controllers/courseController.js';
import { getLessonsByCourse } from '../controllers/lessonController.js';

const router = express.Router();

// Summary stats
router.get('/stats/summary', getPlatformStats);

// Courses CRUD & search/filter
router.route('/')
  .get(getCourses)
  .post(createCourse);

router.route('/:id')
  .get(getCourseById)
  .put(updateCourse)
  .delete(deleteCourse);

// BIZNES QOIDA: Talabani kursga yozdirish (o'rinlar tekshiruvi)
router.post('/:id/enroll', enrollCourse);

// 2 TA BOG'LANGAN OBYEKT: Kursga tegishli darslar
router.get('/:courseId/lessons', getLessonsByCourse);

export default router;
