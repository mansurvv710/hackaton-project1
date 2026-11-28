import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    // Agar Render muhitida MONGODB_URI belgilanmagan bo'lsa ham Atlas ga ulanishi uchun fallback:
    const connUri = process.env.MONGODB_URI || 'mongodb+srv://nmatullohmansurov_db_user:jB2oQbhrL493hBit@cluster0.6a7lg7o.mongodb.net/hackathon?retryWrites=true&w=majority';

    const conn = await mongoose.connect(connUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`✅ MongoDB Atlas muvaffaqiyatli ulandi: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`⚠️ MongoDB ulanishida ogohlantirish: ${error.message}`);
    console.log('ℹ️ In-Memory Fallback rejimida xatosiz davom etmoqda.');
  }
};
