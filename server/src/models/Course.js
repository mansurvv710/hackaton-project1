import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Kurs sarlavhasi kiritilishi shart'],
      trim: true,
      minlength: [3, 'Sarlavha kamida 3 ta belgidan iborat bo\'lishi kerak']
    },
    description: {
      type: String,
      required: [true, 'Kurs tavsifi kiritilishi shart'],
      trim: true
    },
    instructor: {
      type: String,
      required: [true, 'O\'qituvchi ismi kiritilishi shart'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Kategoriya tanlanishi shart'],
      enum: ['Dasturlash', 'Dizayn', 'Marketing', 'Data Science', 'Xorijiy tillar'],
      default: 'Dasturlash'
    },
    level: {
      type: String,
      enum: ['Boshlang\'ich', 'O\'rta', 'Yuqori'],
      default: 'Boshlang\'ich'
    },
    price: {
      type: Number,
      required: [true, 'Kurs narxi kiritilishi shart'],
      min: [0, 'Kurs narxi manfiy bo\'lishi mumkin emas']
    },
    // BIZNES QOIDA: Har bir kursda o'rinlar soni cheklangan
    maxStudents: {
      type: Number,
      required: [true, 'Maksimal o\'quvchilar soni kiritilishi shart'],
      min: [1, 'Kursda kamida 1 ta o\'rin bo\'lishi shart'],
      default: 25
    },
    enrolledCount: {
      type: Number,
      default: 0,
      min: [0, 'Talabalar soni manfiy bo\'lolmaydi']
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 1,
      max: 5
    }
  },
  {
    timestamps: true
  }
);

export const Course = mongoose.model('Course', courseSchema);
