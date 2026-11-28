import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import courseRoutes from './routes/courseRoutes.js';
import lessonRoutes from './routes/lessonRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(morgan('dev'));

// CORS (Hakaton va Vercel uchun ochiq)
app.use(
  cors({
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
  })
);

// Health check endpoint (Render va monitoring uchun zarur)
app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'Connected (Atlas)' : 'In-Memory Mode';
  res.status(200).json({
    status: 'ok',
    timestamp: new Date(),
    service: 'EduFlow EdTech Backend API',
    database: dbStatus,
    uptime: `${Math.floor(process.uptime())}s`
  });
});

// Root route
app.get('/', (req, res) => {
  res.send('🎓 EduFlow EdTech API Server ishlamoqda! API: /api/courses, /api/lessons, /api/health');
});

// REST API Routes
app.use('/api/courses', courseRoutes);
app.use('/api/lessons', lessonRoutes);

// Error handler (404 va 500 lar uchun tushunarli JSON)
app.use((req, res, next) => {
  res.status(404).json({ error: 'Bunday API endpoint mavjud emas: ' + req.originalUrl });
});

app.use((err, req, res, next) => {
  console.error('Server xatosi:', err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Serverda ichki xatolik yuz berdi'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 EduFlow API server http://localhost:${PORT} portida ishga tushdi`);
  console.log(`🩺 Health: http://localhost:${PORT}/api/health`);
});
