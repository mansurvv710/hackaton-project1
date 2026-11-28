import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    driverName: {
      type: String,
      required: [true, 'Haydovchi ismi kiritilishi shart'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Telefon raqami kiritilishi shart'],
      trim: true
    },
    vehicleType: {
      type: String,
      required: [true, 'Transport turi tanlanishi shart'],
      enum: ['Fura (20 tonna)', 'MAN TGX (20 tonna)', 'Isuzu (5 tonna)', 'Gazel (1.5 tonna)', 'Kuryerlik Furgoni (800 kg)'],
      default: 'Isuzu (5 tonna)'
    },
    plateNumber: {
      type: String,
      required: [true, 'Davlat raqami (Plate number) kiritilishi shart'],
      trim: true,
      uppercase: true,
      unique: true
    },
    // BIZNES QOIDA: Maksimal yuk ko'tarish me'yori (kg)
    maxCapacityKg: {
      type: Number,
      required: [true, 'Maksimal yuk ko\'tarish sig\'imi (kg) kiritilishi shart'],
      min: [100, 'Sig\'im kamida 100 kg bo\'lishi kerak']
    },
    currentWeightKg: {
      type: Number,
      default: 0,
      min: [0, 'Yuk og\'irligi manfiy bo\'lolmaydi']
    },
    status: {
      type: String,
      enum: ['Bo\'sh', 'Yuklanmoqda', 'Yo\'lda', 'Yetib borgan', 'Ta\'mirda'],
      default: 'Bo\'sh'
    },
    assignedRoute: {
      type: String,
      default: 'Toshkent - Samarqand'
    },
    // Telemetriya ko'rsatkichlari
    fuelLevelPct: {
      type: Number,
      default: 75,
      min: 0,
      max: 100
    },
    temperatureC: {
      type: Number,
      default: 22
    },
    mileageKm: {
      type: Number,
      default: 12450,
      min: 0
    },
    // 3-MODEL BOG'LIQLIGI: Kim tomonidan qo'shilgan
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
