import mongoose from 'mongoose';

const shipmentSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    senderName: {
      type: String,
      required: [true, 'Jo\'natuvchi nomi kiritilishi shart'],
      trim: true
    },
    receiverName: {
      type: String,
      required: [true, 'Qabul qiluvchi nomi kiritilishi shart'],
      trim: true
    },
    originCity: {
      type: String,
      required: [true, 'Jo\'nash shahri kiritilishi shart'],
      trim: true
    },
    destinationCity: {
      type: String,
      required: [true, 'Yetkazish shahri kiritilishi shart'],
      trim: true
    },
    weightKg: {
      type: Number,
      required: [true, 'Yuk og\'irligi (kg) kiritilishi shart'],
      min: [1, 'Yuk og\'irligi kamida 1 kg bo\'lishi shart']
    },
    cargoType: {
      type: String,
      enum: ['Standart Yuk', 'Tez buziluvchi (Sovutgichli)', 'Xavfli / Kimyoviy', 'Hujjatlar / Posilka'],
      default: 'Standart Yuk'
    },
    status: {
      type: String,
      enum: ['Qabul qilindi', 'Yuklanmoqda', 'Yo\'lda', 'Yetkazildi', 'Bekor qilindi'],
      default: 'Qabul qilindi'
    },
    price: {
      type: Number,
      required: [true, 'Yetkazib berish narxi kiritilishi shart'],
      min: [0, 'Narx manfiy bo\'lishi mumkin emas']
    },
    // 2 TA BOG'LANGAN MODEL: Yuk biriktirilgan transport vositasi
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle'
    },
    deliveryNotes: {
      type: String,
      default: 'Ehtiyotkorlik bilan yetkazilsin.'
    }
  },
  {
    timestamps: true
  }
);

export const Shipment = mongoose.model('Shipment', shipmentSchema);
