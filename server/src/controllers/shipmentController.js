import mongoose from 'mongoose';
import { Shipment } from '../models/Shipment.js';
import { Vehicle } from '../models/Vehicle.js';
import { memoryStore } from '../config/memoryStore.js';

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Barcha yuklar (Qidiruv, Status, CargoType filtrlari)
// @route   GET /api/shipments?search=...&status=...&cargoType=...
export const getShipments = async (req, res) => {
  try {
    const { search, status, cargoType } = req.query;

    if (isDbConnected()) {
      let query = {};
      if (search) {
        query.$or = [
          { trackingNumber: { $regex: search, $options: 'i' } },
          { senderName: { $regex: search, $options: 'i' } },
          { receiverName: { $regex: search, $options: 'i' } },
          { originCity: { $regex: search, $options: 'i' } },
          { destinationCity: { $regex: search, $options: 'i' } }
        ];
      }
      if (status && status !== 'Hammasi') query.status = status;
      if (cargoType && cargoType !== 'Hammasi') query.cargoType = cargoType;

      const shipments = await Shipment.find(query).populate('vehicleId').sort({ createdAt: -1 });
      return res.status(200).json({ success: true, count: shipments.length, data: shipments });
    }

    let filtered = [...memoryStore.shipments];
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(
        item => item.trackingNumber.toLowerCase().includes(s) ||
                item.senderName.toLowerCase().includes(s) ||
                item.receiverName.toLowerCase().includes(s) ||
                item.originCity.toLowerCase().includes(s) ||
                item.destinationCity.toLowerCase().includes(s)
      );
    }
    if (status && status !== 'Hammasi') filtered = filtered.filter(s => s.status === status);
    if (cargoType && cargoType !== 'Hammasi') filtered = filtered.filter(s => s.cargoType === cargoType);

    return res.status(200).json({ success: true, count: filtered.length, data: filtered });
  } catch (err) {
    return res.status(500).json({ error: 'Server xatosi: ' + err.message });
  }
};

// @desc    Yagona yuk tafsilotlari
// @route   GET /api/shipments/:id
export const getShipmentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz yuk ID' });
      }
      const shipment = await Shipment.findById(id).populate('vehicleId');
      if (!shipment) return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });
      return res.status(200).json({ success: true, data: shipment });
    }

    const shipment = memoryStore.shipments.find(s => s._id === id || s.trackingNumber === id);
    if (!shipment) return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });
    return res.status(200).json({ success: true, data: shipment });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// @desc    Yangi yuk yaratish (SERVER VALIDATION + BIZNES QOIDA: Sig'im tekshiruvi)
// @route   POST /api/shipments
export const createShipment = async (req, res) => {
  try {
    const {
      senderName,
      receiverName,
      originCity,
      destinationCity,
      weightKg,
      cargoType,
      price,
      vehicleId,
      deliveryNotes
    } = req.body;

    if (!senderName || senderName.trim().length < 2) {
      return res.status(400).json({ error: 'Jo\'natuvchi nomi kamida 2 ta belgidan iborat bo\'lishi shart' });
    }
    if (!receiverName || receiverName.trim().length < 2) {
      return res.status(400).json({ error: 'Qabul qiluvchi nomi kamida 2 ta belgidan iborat bo\'lishi shart' });
    }
    if (!originCity || !destinationCity) {
      return res.status(400).json({ error: 'Jo\'nash va yetkazish shaharlari ko\'rsatilishi shart' });
    }
    if (!weightKg || isNaN(weightKg) || Number(weightKg) < 1) {
      return res.status(400).json({ error: 'Yuk og\'irligi to\'g\'ri raqamda (kamida 1 kg) kiritilishi shart' });
    }
    if (price === undefined || isNaN(price) || Number(price) < 0) {
      return res.status(400).json({ error: 'Yetkazib berish narxi 0 yoki undan yuqori bo\'lishi shart' });
    }

    const numericWeight = Number(weightKg);
    const trackingNumber = 'TRK-' + Math.floor(10000 + Math.random() * 90000);

    // BIZNES QOIDA TEKSHIRUVI: Transport sig'imidan ortiq yuk ortish taqiqlanadi
    if (vehicleId) {
      if (isDbConnected()) {
        if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
          return res.status(400).json({ error: 'Yaroqsiz transport ID' });
        }
        const vehicle = await Vehicle.findById(vehicleId);
        if (!vehicle) return res.status(404).json({ error: 'Tanlangan transport vositasi topilmadi' });

        const availableSpaceKg = vehicle.maxCapacityKg - vehicle.currentWeightKg;
        if (numericWeight > availableSpaceKg) {
          return res.status(400).json({
            error: `Xatolik: Transport sig'imidan ortiqcha yuklash taqiqlanadi! Maksimal sig'im: ${vehicle.maxCapacityKg.toLocaleString()} kg, mavjud bo'sh joy: ${availableSpaceKg.toLocaleString()} kg, kiritilgan yuk: ${numericWeight.toLocaleString()} kg.`
          });
        }

        vehicle.currentWeightKg += numericWeight;
        if (vehicle.status === 'Bo\'sh') vehicle.status = 'Yuklanmoqda';
        await vehicle.save();
      } else {
        const vehicle = memoryStore.vehicles.find(v => v._id === vehicleId);
        if (!vehicle) return res.status(404).json({ error: 'Tanlangan transport vositasi topilmadi' });

        const availableSpaceKg = vehicle.maxCapacityKg - vehicle.currentWeightKg;
        if (numericWeight > availableSpaceKg) {
          return res.status(400).json({
            error: `Xatolik: Transport sig'imidan ortiqcha yuklash taqiqlanadi! Maksimal sig'im: ${vehicle.maxCapacityKg.toLocaleString()} kg, mavjud bo'sh joy: ${availableSpaceKg.toLocaleString()} kg, kiritilgan yuk: ${numericWeight.toLocaleString()} kg.`
          });
        }

        vehicle.currentWeightKg += numericWeight;
        if (vehicle.status === 'Bo\'sh') vehicle.status = 'Yuklanmoqda';
      }
    }

    const shipmentData = {
      trackingNumber,
      senderName: senderName.trim(),
      receiverName: receiverName.trim(),
      originCity: originCity.trim(),
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      cargoType: cargoType || 'Standart Yuk',
      status: 'Qabul qilindi',
      price: Number(price),
      vehicleId: vehicleId || null,
      deliveryNotes: deliveryNotes?.trim() || 'Ehtiyotkorlik bilan yetkazilsin.'
    };

    if (isDbConnected()) {
      const created = await Shipment.create(shipmentData);
      return res.status(201).json({ success: true, data: created });
    }

    const mockCreated = {
      _id: 's-' + Date.now(),
      ...shipmentData,
      createdAt: new Date().toISOString()
    };
    memoryStore.shipments.unshift(mockCreated);
    return res.status(201).json({ success: true, data: mockCreated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Yuk ma'lumotlari va holatini yangilash
// @route   PUT /api/shipments/:id
export const updateShipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { senderName, receiverName, originCity, destinationCity, weightKg, cargoType, price, status, deliveryNotes } = req.body;

    if (weightKg !== undefined && (isNaN(weightKg) || Number(weightKg) < 1)) {
      return res.status(400).json({ error: 'Yuk og\'irligi kamida 1 kg bo\'lishi shart' });
    }
    if (price !== undefined && (isNaN(price) || Number(price) < 0)) {
      return res.status(400).json({ error: 'Narx manfiy bo\'lishi mumkin emas' });
    }

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz yuk ID' });
      }
      const existing = await Shipment.findById(id);
      if (!existing) return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });

      const updated = await Shipment.findByIdAndUpdate(
        id,
        {
          ...(senderName && { senderName: senderName.trim() }),
          ...(receiverName && { receiverName: receiverName.trim() }),
          ...(originCity && { originCity }),
          ...(destinationCity && { destinationCity }),
          ...(weightKg !== undefined && { weightKg: Number(weightKg) }),
          ...(cargoType && { cargoType }),
          ...(price !== undefined && { price: Number(price) }),
          ...(status && { status }),
          ...(deliveryNotes !== undefined && { deliveryNotes })
        },
        { new: true, runValidators: true }
      );

      // Agar yetkazildi yoki bekor qilindi bo'lsa, mashinadagi og'irlikni bo'shatish
      if (existing.vehicleId && status && (status === 'Yetkazildi' || status === 'Bekor qilindi') && existing.status !== status) {
        const vehicle = await Vehicle.findById(existing.vehicleId);
        if (vehicle) {
          vehicle.currentWeightKg = Math.max(0, vehicle.currentWeightKg - existing.weightKg);
          if (vehicle.currentWeightKg === 0) vehicle.status = 'Bo\'sh';
          await vehicle.save();
        }
      }

      return res.status(200).json({ success: true, data: updated });
    }

    const index = memoryStore.shipments.findIndex(s => s._id === id);
    if (index === -1) return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });

    const existing = memoryStore.shipments[index];
    if (existing.vehicleId && status && (status === 'Yetkazildi' || status === 'Bekor qilindi') && existing.status !== status) {
      const vehicle = memoryStore.vehicles.find(v => v._id === existing.vehicleId);
      if (vehicle) {
        vehicle.currentWeightKg = Math.max(0, vehicle.currentWeightKg - existing.weightKg);
        if (vehicle.currentWeightKg === 0) vehicle.status = 'Bo\'sh';
      }
    }

    memoryStore.shipments[index] = {
      ...existing,
      ...(senderName && { senderName: senderName.trim() }),
      ...(receiverName && { receiverName: receiverName.trim() }),
      ...(originCity && { originCity }),
      ...(destinationCity && { destinationCity }),
      ...(weightKg !== undefined && { weightKg: Number(weightKg) }),
      ...(cargoType && { cargoType }),
      ...(price !== undefined && { price: Number(price) }),
      ...(status && { status }),
      ...(deliveryNotes !== undefined && { deliveryNotes })
    };

    return res.status(200).json({ success: true, data: memoryStore.shipments[index] });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Yuk jo'natmasini o'chirish (va transport og'irligini qayta hisoblash)
// @route   DELETE /api/shipments/:id
export const deleteShipment = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz yuk ID' });
      }
      const deleted = await Shipment.findByIdAndDelete(id);
      if (!deleted) return res.status(404).json({ error: 'Yuk topilmadi' });

      if (deleted.vehicleId && deleted.status !== 'Yetkazildi' && deleted.status !== 'Bekor qilindi') {
        const vehicle = await Vehicle.findById(deleted.vehicleId);
        if (vehicle) {
          vehicle.currentWeightKg = Math.max(0, vehicle.currentWeightKg - deleted.weightKg);
          if (vehicle.currentWeightKg === 0) vehicle.status = 'Bo\'sh';
          await vehicle.save();
        }
      }
      return res.status(200).json({ success: true, message: 'Yuk jo\'natmasi o\'chirildi', id });
    }

    const index = memoryStore.shipments.findIndex(s => s._id === id);
    if (index === -1) return res.status(404).json({ error: 'Yuk topilmadi' });

    const deleted = memoryStore.shipments[index];
    if (deleted.vehicleId && deleted.status !== 'Yetkazildi' && deleted.status !== 'Bekor qilindi') {
      const vehicle = memoryStore.vehicles.find(v => v._id === deleted.vehicleId);
      if (vehicle) {
        vehicle.currentWeightKg = Math.max(0, vehicle.currentWeightKg - deleted.weightKg);
        if (vehicle.currentWeightKg === 0) vehicle.status = 'Bo\'sh';
      }
    }

    memoryStore.shipments.splice(index, 1);
    return res.status(200).json({ success: true, message: 'Yuk o\'chirildi', id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
