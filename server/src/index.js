import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import itemRoutes from './routes/itemRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(morgan('dev'));

// CORS configuration (Hakaton uchun moslashuvchan)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, postman) or matching origins
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(null, true); // Hakaton paytida CORS xatosi chiqmasligi uchun ochiq
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
  })
);

// Health check endpoint (Render va monitoring uchun zarur)
app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected / Memory Mode';
  res.json({
    status: 'ok',
    timestamp: new Date(),
    service: 'Hackathon Backend API',
    database: dbStatus,
    uptime: `${Math.floor(process.uptime())}s`
  });
});

// Asosiy route
app.get('/', (req, res) => {
  res.send('🚀 Hackathon API Server ishlayapti! API: /api/items, Health: /api/health');
});

// API Routes
app.use('/api/items', itemRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('Server xatosi:', err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Serverda ichki xatolik yuz berdi'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server http://localhost:${PORT} portida ishga tushdi`);
  console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
});
