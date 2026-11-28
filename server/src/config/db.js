import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const connUri = process.env.MONGODB_URI;
    if (!connUri) {
      console.warn('⚠️  OGOHLANTIRISH: MONGODB_URI sozlanmagan! .env faylni tekshiring.');
      return;
    }

    const conn = await mongoose.connect(connUri);
    console.log(`✅ MongoDB ulandi: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB ulanishida xatolik: ${error.message}`);
    console.log('ℹ️  Eslatma: MongoDB ulanmagan bo\'lsa ham server ishlayveradi (mock yoki Atlas URI bering).');
  }
};
