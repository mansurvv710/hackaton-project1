import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Bog\'langan kurs IDsi (courseId) ko\'rsatilishi shart']
    },
    title: {
      type: String,
      required: [true, 'Dars mavzusi kiritilishi shart'],
      trim: true,
      minlength: [2, 'Dars mavzusi kamida 2 ta belgidan iborat bo\'lishi kerak']
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Dars davomiyligi (daqiqa) kiritilishi shart'],
      min: [1, 'Davomiylik kamida 1 daqiqa bo\'lishi kerak']
    },
    content: {
      type: String,
      default: 'Ushbu dars amaliy va nazariy qismlardan iborat.'
    },
    videoUrl: {
      type: String,
      default: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
    },
    isCompleted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

export const Lesson = mongoose.model('Lesson', lessonSchema);
