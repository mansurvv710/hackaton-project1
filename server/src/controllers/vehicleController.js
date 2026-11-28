import mongoose from 'mongoose';
import { Vehicle } from '../models/Vehicle.js';
import { Shipment } from '../models/Shipment.js';

// Hakaton In-Memory Fallback
let inMemoryVehicles = [
  {
    _id: 'v-101',
    driverName: 'Rustam Rahimov',
    phone: '+998 90 123 45 67',
    vehicleType: 'Fura (20 tonna)',
    plateNumber: '01 777 AAA',
    maxCapacityKg: 20000,
    currentWeightKg: 14500,
    status: 'Yo\'lda',
    assignedRoute: 'Toshkent - Samarqand - Buxoro',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'v-102',
    driverName: 'Jasur Karimov',
    phone: '+998 93 987 65 43',
    vehicleType: 'Isuzu (5 tonna)',
    plateNumber: '10 456 BBB',
    maxCapacityKg: 5000,
    currentWeightKg: 5000, // To'lgan transport (Biznes qoidani tekshirish uchun)
    status: 'Yuklanmoqda',
    assignedRoute: 'Toshkent - Farg\'ona - Andijon',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'v-103',
    driverName: 'Azizbek Qodirov',
    phone: '+998 99 555 11 22',
    vehicleType: 'Gazel (1.5 tonna)',
    plateNumber: '01 123 CCC',
    maxCapacityKg: 1500,
    currentWeightKg: 450,
    status: 'Bo\'sh',
    assignedRoute: 'Toshkent shahar ichida',
    createdAt: new Date().toISOString()
  }
];

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Barcha transport vositalari
// @route   GET /api/vehicles
export const getVehicles = async (req, res) => {
  try {
    const { status, type } = req.query;

    if (isDbConnected()) {
      let query = {};
      if (status && status !== 'Hammasi') query.status = status;
      if (type && type !== 'Hammasi') query.vehicleType = type;

      const vehicles = await Vehicle.find(query).sort({ createdAt: -1 });
      return res.status(200).json({ success: true, count: vehicles.length, data: vehicles });
    }

    let filtered = [...inMemoryVehicles];
    if (status && status !== 'Hammasi') filtered = filtered.filter(v => v.status === status);
    if (type && type !== 'Hammasi') filtered = filtered.filter(v => v.vehicleType === type);

    return res.status(200).json({ success: true, count: filtered.length, data: filtered });
  } catch (err) {
    return res.status(500).json({ error: 'Server xatosi: ' + err.message });
  }
};

// @desc    Yangi transport vositasini qo'shish
// @route   POST /api/vehicles
export const createVehicle = async (req, res) => {
  try {
    const { driverName, phone, vehicleType, plateNumber, maxCapacityKg, assignedRoute } = req.body;

    if (!driverName || driverName.trim().length < 2) {
      return res.status(400).json({ error: 'Haydovchi ismi kamida 2 ta belgidan iborat bo\'lishi shart' });
    }
    if (!phone) {
      return res.status(400).json({ error: 'Telefon raqami kiritilishi shart' });
    }
    if (!plateNumber) {
      return res.status(400).json({ error: 'Davlat raqami (Plate number) kiritilishi shart' });
    }
    if (!maxCapacityKg || isNaN(maxCapacityKg) || Number(maxCapacityKg) < 100) {
      return res.status(400).json({ error: 'Maksimal yuk ko\'tarish sig\'imi kamida 100 kg bo\'lishi shart' });
    }

    const vehicleData = {
      driverName: driverName.trim(),
      phone: phone.trim(),
      vehicleType: vehicleType || 'Isuzu (5 tonna)',
      plateNumber: plateNumber.trim().toUpperCase(),
      maxCapacityKg: Number(maxCapacityKg),
      currentWeightKg: 0,
      status: 'Bo\'sh',
      assignedRoute: assignedRoute || 'Toshkent - Samarqand'
    };

    if (isDbConnected()) {
      const created = await Vehicle.create(vehicleData);
      return res.status(201).json({ success: true, data: created });
    }

    const mockCreated = {
      _id: 'v-' + Date.now(),
      ...vehicleData,
      createdAt: new Date().toISOString()
    };
    inMemoryVehicles.unshift(mockCreated);
    return res.status(201).json({ success: true, data: mockCreated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Transport vositasiga biriktirilgan yuklarni olish
// @route   GET /api/vehicles/:id/shipments
export const getVehicleShipments = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz transport ID' });
      }
      const shipments = await Shipment.find({ vehicleId: id }).sort({ createdAt: -1 });
      return res.status(200).json({ success: true, count: shipments.length, data: shipments });
    }

    // In memory
    const shipments = [
      {
        _id: 's-501',
        trackingNumber: 'TRK-98214',
        senderName: 'Artel Logistics',
        receiverName: 'Samarqand Savdo Markazi',
        originCity: 'Toshkent',
        destinationCity: 'Samarqand',
        weightKg: 4500,
        cargoType: 'Standart Yuk',
        status: 'Yo\'lda',
        price: 2800000,
        vehicleId: id,
        createdAt: new Date().toISOString()
      }
    ];

    return res.status(200).json({ success: true, count: shipments.length, data: shipments });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// @desc    Logistika boshqaruv paneli umumiy statistikasi
// @route   GET /api/stats/summary
export const getLogisticsStats = async (req, res) => {
  try {
    if (isDbConnected()) {
      const totalVehicles = await Vehicle.countDocuments();
      const totalShipments = await Shipment.countDocuments();
      const shipments = await Shipment.find();
      const deliveredCount = shipments.filter(s => s.status === 'Yetkazildi').length;
      const inTransitCount = shipments.filter(s => s.status === 'Yo\'lda').length;
      const totalWeightKg = shipments.reduce((sum, s) => sum + (s.weightKg || 0), 0);
      const totalRevenue = shipments.reduce((sum, s) => sum + (s.price || 0), 0);

      return res.status(200).json({
        success: true,
        data: {
          totalVehicles,
          totalShipments,
          deliveredCount,
          inTransitCount,
          totalWeightTons: (totalWeightKg / 1000).toFixed(1),
          totalRevenue
        }
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        totalVehicles: inMemoryVehicles.length,
        totalShipments: 4,
        deliveredCount: 1,
        inTransitCount: 2,
        totalWeightTons: '19.9',
        totalRevenue: 12400000
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
