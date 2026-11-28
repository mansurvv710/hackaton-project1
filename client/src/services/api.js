import axios from 'axios';

// Agar muhit o'zgaruvchisi bo'lmasa, Render jonli backend manzilidan foydalanadi (Localhost xatoligi chiqmasligi uchun)
const API_BASE = import.meta.env.VITE_API_URL || 'https://hackaton-project1.onrender.com/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 12000
});

// Response interceptor: xatoliklarni serverning { error: "..." } formatidan chiroyli ajratib olish
api.interceptors.response.use(
  (response) => response,
  (err) => {
    const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Noma\'lum xatolik yuz berdi';
    return Promise.reject(new Error(message));
  }
);

// Health check
export const checkHealth = async () => {
  const res = await api.get('/health');
  return res.data;
};

// Platforma statistikasi
export const getPlatformStats = async () => {
  const res = await api.get('/courses/stats/summary');
  return res.data;
};

// Kurslar (CRUD + Search & Filter)
export const getCourses = async (params = {}) => {
  const res = await api.get('/courses', { params });
  return res.data;
};

export const getCourseById = async (id) => {
  const res = await api.get(`/courses/${id}`);
  return res.data;
};

export const createCourse = async (courseData) => {
  const res = await api.post('/courses', courseData);
  return res.data;
};

export const updateCourse = async (id, courseData) => {
  const res = await api.put(`/courses/${id}`, courseData);
  return res.data;
};

export const deleteCourse = async (id) => {
  const res = await api.delete(`/courses/${id}`);
  return res.data;
};

// BIZNES QOIDA: Talabani kursga yozdirish (O'rinlar nazorati)
export const enrollCourse = async (id) => {
  const res = await api.post(`/courses/${id}/enroll`);
  return res.data;
};

// Darslar (2-bog'langan model)
export const getCourseLessons = async (courseId) => {
  const res = await api.get(`/courses/${courseId}/lessons`);
  return res.data;
};

export const createLesson = async (lessonData) => {
  const res = await api.post('/lessons', lessonData);
  return res.data;
};

export const updateLesson = async (id, lessonData) => {
  const res = await api.put(`/lessons/${id}`, lessonData);
  return res.data;
};

export const deleteLesson = async (id) => {
  const res = await api.delete(`/lessons/${id}`);
  return res.data;
};

export default api;
