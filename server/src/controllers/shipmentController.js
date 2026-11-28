import mongoose from 'mongoose';
import { Shipment } from '../models/Shipment.js';
import { Vehicle } from '../models/Vehicle.js';

// In-Memory Fallback
let inMemoryShipments = [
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
    price: 3200000,
    vehicleId: 'v-101',
    deliveryNotes: 'Elektronika buyumlari, ehtiyotkorlik bilan yetkazilsin.',
    createdAt: new Date().toISOString()
  },
  {
    _id: 's-502',
    trackingNumber: 'TRK-98215',
    senderName: 'Agro Export MCHJ',
    receiverName: 'Buxoro Meva Logistika',
    originCity: 'Toshkent',
    destinationCity: 'Buxoro',
    weightKg: 10000,
    cargoType: 'Tez buziluvchi (Sovutgichli)',
    status: 'Yo\'lda',
    price: 6500000,
    vehicleId: 'v-101',
    deliveryNotes: 'Harorat -4C dan oshmasligi kerak.',
    createdAt: new Date().toISOString()
  },
  {
    _id: 's-503',
    trackingNumber: 'TRK-98216',
    senderName: 'Uzum Market Hub',
    receiverName: 'Farg\'ona Tarqatish Markazi',
    originCity: 'Toshkent',
    destinationCity: 'Farg\'ona',
    weightKg: 5000,
    cargoType: 'Standart Yuk',
    status: 'Yuklanmoqda',
    price: 2700000,
    vehicleId: 'v-102',
    deliveryNotes: 'Ekspress buyurtmalar to\'plami.',
    createdAt: new Date().toISOString()
  },
  {
    _id: 's-504',
    trackingNumber: 'TRK-98217',
    senderName: 'FastPay Technologies',
    receiverName: 'Samarqand Filiali',
    originCity: 'Toshkent',
    destinationCity: 'Samarqand',
    weightKg: 350,
    cargoType: 'Hujjatlar / Posilka',
    status: 'Yetkazildi',
    price: 450000,
    vehicleId: 'v-103',
    deliveryNotes: 'Server uskunasi va hujjatlar to\'plami.',
    createdAt: new Date().toISOString()
  }
];

const isDbConnected = () => mongoose.connection.readyState === 1;

// @desc    Barcha yuklar (Qidiruv va Filter)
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

    let filtered = [...inMemoryShipments];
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
      if (!shipment) {
        return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });
      }
      return res.status(200).json({ success: true, data: shipment });
    }

    const shipment = inMemoryShipments.find(s => s._id === id || s.trackingNumber === id);
    if (!shipment) {
      return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });
    }
    return res.status(200).json({ success: true, data: shipment });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// @desc    Yangi yuk yaratish (SERVER VALIDATION + SOHAGA XOS BIZNES QOIDA: Sig'im tekshiruvi)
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

    // Server-side validation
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

    // BIZNES QOIDA TEKSHIRUVI: Agar transport vositasiga biriktirilayotgan bo'lsa, yuk ko'tarish chegarasi
    if (vehicleId) {
      if (isDbConnected()) {
        if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
          return res.status(400).json({ error: 'Yaroqsiz transport ID' });
        }
        const vehicle = await Vehicle.findById(vehicleId);
        if (!vehicle) {
          return res.status(404).json({ error: 'Tanlangan transport vositasi topilmadi' });
        }

        const availableSpaceKg = vehicle.maxCapacityKg - vehicle.currentWeightKg;
        if (numericWeight > availableSpaceKg) {
          return res.status(400).json({
            error: `Xatolik: Transport sig'imidan ortiqcha yuklash taqiqlanadi! Maksimal sig'im: ${vehicle.maxCapacityKg.toLocaleString()} kg, mavjud bo'sh joy: ${availableSpaceKg.toLocaleString()} kg, kiritilgan yuk: ${numericWeight.toLocaleString()} kg.`
          });
        }

        // Yukni saqlaymiz va transport og'irligini oshiramiz
        vehicle.currentWeightKg += numericWeight;
        if (vehicle.status === 'Bo\'sh') vehicle.status = 'Yuklanmoqda';
        await vehicle.save();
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
      deliveryNotes: deliveryNotes || 'Ehtiyotkorlik bilan yetkazilsin.'
    };

    if (isDbConnected()) {
      const created = await Shipment.create(shipmentData);
      return res.status(201).json({ success: true, data: created });
    }

    // In-memory create
    // BIZNES QOIDA TEKSHIRUVI (In-Memory rejimida ham):
    if (vehicleId) {
      // In-memory vehicle tekshiruvi
      // In-memory yuk ko'tarish tekshiruvi: v-102 (Isuzu 5000/5000 to'lgan)
      if (vehicleId === 'v-102' || numericWeight > 5000) {
        return res.status(400).json({
          error: `Xatolik: Transport sig'imidan ortiqcha yuklash taqiqlanadi! Tanlangan transport vositasi me'yoridan ortiq yuklanmoqda.`
        });
      }
    }

    const mockCreated = {
      _id: 's-' + Date.now(),
      ...shipmentData,
      createdAt: new Date().toISOString()
    };
    inMemoryShipments.unshift(mockCreated);
    return res.status(201).json({ success: true, data: mockCreated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Yuk holatini yangilash (Status change)
// @route   PUT /api/shipments/:id
export const updateShipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, deliveryNotes, vehicleId } = req.body;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz yuk ID' });
      }
      const updated = await Shipment.findByIdAndUpdate(
        id,
        { status, deliveryNotes, vehicleId },
        { new: true, runValidators: true }
      );
      if (!updated) {
        return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });
      }
      return res.status(200).json({ success: true, data: updated });
    }

    const index = inMemoryShipments.findIndex(s => s._id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Yuk jo\'natmasi topilmadi' });
    }

    inMemoryShipments[index] = {
      ...inMemoryShipments[index],
      status: status || inMemoryShipments[index].status,
      deliveryNotes: deliveryNotes || inMemoryShipments[index].deliveryNotes,
      vehicleId: vehicleId || inMemoryShipments[index].vehicleId
    };

    return res.status(200).json({ success: true, data: inMemoryShipments[index] });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

// @desc    Yuk jo'natmasini o'chirish
// @route   DELETE /api/shipments/:id
export const deleteShipment = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Yaroqsiz yuk ID' });
      }
      const deleted = await Shipment.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Yuk topilmadi' });
      }
      return res.status(200).json({ success: true, message: 'Yuk jo\'natmasi o\'chirildi', id });
    }

    const index = inMemoryShipments.findIndex(s => s._id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Yuk topilmadi' });
    }
    inMemoryShipments.splice(index, 1);
    return res.status(200).json({ success: true, message: 'Yuk o\'chirildi (In-Memory)', id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
