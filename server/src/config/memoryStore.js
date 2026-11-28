import { Vehicle } from '../models/Vehicle.js';
import { Shipment } from '../models/Shipment.js';

export const memoryStore = {
  users: [],
  vehicles: [
    {
      _id: 'v-101',
      driverName: 'Rustam Rahimov',
      phone: '+998 90 123 45 67',
      vehicleType: 'MAN TGX (20 tonna)',
      plateNumber: '01 777 AAA',
      maxCapacityKg: 20000,
      currentWeightKg: 14500,
      status: 'Yo\'lda',
      assignedRoute: 'Toshkent - Samarqand - Buxoro - Nukus',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'v-102',
      driverName: 'Jasur Karimov',
      phone: '+998 93 987 65 43',
      vehicleType: 'Isuzu (5 tonna)',
      plateNumber: '10 456 BBB',
      maxCapacityKg: 5000,
      currentWeightKg: 5000,
      status: 'Yuklanmoqda',
      assignedRoute: 'Toshkent - Olmaota - Moskva',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'v-103',
      driverName: 'Azizbek Qodirov',
      phone: '+998 99 555 11 22',
      vehicleType: 'Gazel (1.5 tonna)',
      plateNumber: '01 123 CCC',
      maxCapacityKg: 1500,
      currentWeightKg: 350,
      status: 'Bo\'sh',
      assignedRoute: 'Toshkent shahar ichida',
      createdAt: new Date().toISOString()
    }
  ],
  shipments: [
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
  ]
};

// MongoDB Atlas bo'sh bo'lsa boshlang'ich real ma'lumotlarni avtomatik joylash
export const seedDatabaseIfEmpty = async () => {
  try {
    const vehicleCount = await Vehicle.countDocuments();
    if (vehicleCount === 0) {
      const createdVehicles = await Vehicle.insertMany([
        {
          driverName: 'Rustam Rahimov',
          phone: '+998 90 123 45 67',
          vehicleType: 'Fura (20 tonna)',
          plateNumber: '01 777 AAA',
          maxCapacityKg: 20000,
          currentWeightKg: 14500,
          status: 'Yo\'lda',
          assignedRoute: 'Toshkent - Samarqand - Buxoro'
        },
        {
          driverName: 'Jasur Karimov',
          phone: '+998 93 987 65 43',
          vehicleType: 'Isuzu (5 tonna)',
          plateNumber: '10 456 BBB',
          maxCapacityKg: 5000,
          currentWeightKg: 5000,
          status: 'Yuklanmoqda',
          assignedRoute: 'Toshkent - Farg\'ona - Andijon'
        },
        {
          driverName: 'Azizbek Qodirov',
          phone: '+998 99 555 11 22',
          vehicleType: 'Gazel (1.5 tonna)',
          plateNumber: '01 123 CCC',
          maxCapacityKg: 1500,
          currentWeightKg: 350,
          status: 'Bo\'sh',
          assignedRoute: 'Toshkent shahar ichida'
        }
      ]);

      await Shipment.insertMany([
        {
          trackingNumber: 'TRK-98214',
          senderName: 'Artel Logistics',
          receiverName: 'Samarqand Savdo Markazi',
          originCity: 'Toshkent',
          destinationCity: 'Samarqand',
          weightKg: 4500,
          cargoType: 'Standart Yuk',
          status: 'Yo\'lda',
          price: 3200000,
          vehicleId: createdVehicles[0]._id,
          deliveryNotes: 'Elektronika buyumlari, ehtiyotkorlik bilan yetkazilsin.'
        },
        {
          trackingNumber: 'TRK-98215',
          senderName: 'Agro Export MCHJ',
          receiverName: 'Buxoro Meva Logistika',
          originCity: 'Toshkent',
          destinationCity: 'Buxoro',
          weightKg: 10000,
          cargoType: 'Tez buziluvchi (Sovutgichli)',
          status: 'Yo\'lda',
          price: 6500000,
          vehicleId: createdVehicles[0]._id,
          deliveryNotes: 'Harorat -4C dan oshmasligi kerak.'
        },
        {
          trackingNumber: 'TRK-98216',
          senderName: 'Uzum Market Hub',
          receiverName: 'Farg\'ona Tarqatish Markazi',
          originCity: 'Toshkent',
          destinationCity: 'Farg\'ona',
          weightKg: 5000,
          cargoType: 'Standart Yuk',
          status: 'Yuklanmoqda',
          price: 2700000,
          vehicleId: createdVehicles[1]._id,
          deliveryNotes: 'Ekspress buyurtmalar to\'plami.'
        },
        {
          trackingNumber: 'TRK-98217',
          senderName: 'FastPay Technologies',
          receiverName: 'Samarqand Filiali',
          originCity: 'Toshkent',
          destinationCity: 'Samarqand',
          weightKg: 350,
          cargoType: 'Hujjatlar / Posilka',
          status: 'Yetkazildi',
          price: 450000,
          vehicleId: createdVehicles[2]._id,
          deliveryNotes: 'Server uskunasi va hujjatlar to\'plami.'
        }
      ]);
      console.log('🌱 MongoDB Atlas boshlang\'ich ma\'lumotlar bilan to\'ldirildi!');
    }
  } catch (err) {
    console.warn('Seed xatosi:', err.message);
  }
};
