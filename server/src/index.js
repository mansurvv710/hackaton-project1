import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import shipmentRoutes from './routes/shipmentRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { getLogisticsStats } from './controllers/vehicleController.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(morgan('dev'));

// CORS (Production & Hackathon Open)
app.use(
  cors({
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
  })
);

// Health check endpoint (Render va Vercel monitoring)
app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'Connected (Atlas)' : 'In-Memory Mode';
  res.status(200).json({
    status: 'ok',
    timestamp: new Date(),
    service: 'LogiFlow Pro Logistics Backend API',
    database: dbStatus,
    uptime: `${Math.floor(process.uptime())}s`
  });
});

// Summary Stats
app.get('/api/stats/summary', getLogisticsStats);

// REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/vehicles', vehicleRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('🚛 LogiFlow Pro Logistics API Server ishlamoqda! API: /api/shipments, /api/vehicles, /api/stats/summary');
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Bunday API endpoint mavjud emas: ' + req.originalUrl });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server xatosi:', err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Serverda ichki xatolik yuz berdi'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 LogiFlow Pro server http://localhost:${PORT} portida ishga tushdi`);
});
