import mongoose from 'mongoose';
import { Vehicle } from '../models/Vehicle.js';
import { Shipment } from '../models/Shipment.js';
import { memoryStore } from '../config/memoryStore.js';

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

    let filtered = [...memoryStore.vehicles];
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
    if (!phone || phone.trim().length < 5) {
      return res.status(400).json({ error: 'Telefon raqami to\'g\'ri kiritilishi shart' });
    }
    if (!plateNumber || plateNumber.trim().length < 3) {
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
      assignedRoute: assignedRoute?.trim() || 'Toshkent - Samarqand'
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
    memoryStore.vehicles.unshift(mockCreated);
    return res.status(201).json({ success: true, data: mockCreated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Transport vositasini tahrirlash
// @route   PUT /api/vehicles/:id
export const updateVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const { driverName, phone, vehicleType, plateNumber, maxCapacityKg, status, assignedRoute } = req.body;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz transport ID' });
      }
      const updated = await Vehicle.findByIdAndUpdate(
        id,
        { driverName, phone, vehicleType, plateNumber, maxCapacityKg, status, assignedRoute },
        { new: true, runValidators: true }
      );
      if (!updated) return res.status(404).json({ error: 'Transport topilmadi' });
      return res.status(200).json({ success: true, data: updated });
    }

    const idx = memoryStore.vehicles.findIndex(v => v._id === id);
    if (idx === -1) return res.status(404).json({ error: 'Transport topilmadi' });

    memoryStore.vehicles[idx] = {
      ...memoryStore.vehicles[idx],
      ...(driverName && { driverName: driverName.trim() }),
      ...(phone && { phone: phone.trim() }),
      ...(vehicleType && { vehicleType }),
      ...(plateNumber && { plateNumber: plateNumber.trim().toUpperCase() }),
      ...(maxCapacityKg !== undefined && { maxCapacityKg: Number(maxCapacityKg) }),
      ...(status && { status }),
      ...(assignedRoute && { assignedRoute: assignedRoute.trim() })
    };
    return res.status(200).json({ success: true, data: memoryStore.vehicles[idx] });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Transport vositasini o'chirish
// @route   DELETE /api/vehicles/:id
export const deleteVehicle = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz transport ID' });
      }
      const deleted = await Vehicle.findByIdAndDelete(id);
      if (!deleted) return res.status(404).json({ error: 'Transport topilmadi' });
      await Shipment.updateMany({ vehicleId: id }, { $unset: { vehicleId: '' } });
      return res.status(200).json({ success: true, message: 'Transport o\'chirildi', id });
    }

    const idx = memoryStore.vehicles.findIndex(v => v._id === id);
    if (idx === -1) return res.status(404).json({ error: 'Transport topilmadi' });
    memoryStore.vehicles.splice(idx, 1);
    memoryStore.shipments.forEach(s => {
      if (s.vehicleId === id) s.vehicleId = null;
    });
    return res.status(200).json({ success: true, message: 'Transport o\'chirildi', id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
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

    const shipments = memoryStore.shipments.filter(s => s.vehicleId === id);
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
      const shipments = await Shipment.find();
      const deliveredCount = shipments.filter(s => s.status === 'Yetkazildi').length;
      const inTransitCount = shipments.filter(s => s.status === 'Yo\'lda').length;
      const totalWeightKg = shipments.reduce((sum, s) => sum + (s.weightKg || 0), 0);
      const totalRevenue = shipments.reduce((sum, s) => sum + (s.price || 0), 0);

      return res.status(200).json({
        success: true,
        data: {
          totalVehicles,
          totalShipments: shipments.length,
          deliveredCount,
          inTransitCount,
          totalWeightTons: (totalWeightKg / 1000).toFixed(1),
          totalRevenue
        }
      });
    }

    const shipments = memoryStore.shipments;
    const totalWeightKg = shipments.reduce((sum, s) => sum + (s.weightKg || 0), 0);
    const totalRevenue = shipments.reduce((sum, s) => sum + (s.price || 0), 0);

    return res.status(200).json({
      success: true,
      data: {
        totalVehicles: memoryStore.vehicles.length,
        totalShipments: shipments.length,
        deliveredCount: shipments.filter(s => s.status === 'Yetkazildi').length,
        inTransitCount: shipments.filter(s => s.status === 'Yo\'lda').length,
        totalWeightTons: (totalWeightKg / 1000).toFixed(1),
        totalRevenue
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
