import express from 'express';
import {
  createLesson,
  updateLesson,
  deleteLesson
} from '../controllers/lessonController.js';

const router = express.Router();

router.route('/')
  .post(createLesson);

router.route('/:id')
  .put(updateLesson)
  .delete(deleteLesson);

export default router;
