import mongoose from 'mongoose';
import { seedDatabaseIfEmpty } from './memoryStore.js';

export const connectDB = async () => {
  try {
    const connUri = process.env.MONGODB_URI || 'mongodb+srv://nmatullohmansurov_db_user:jB2oQbhrL493hBit@cluster0.6a7lg7o.mongodb.net/hackathon?retryWrites=true&w=majority';

    const conn = await mongoose.connect(connUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`✅ MongoDB Atlas muvaffaqiyatli ulandi: ${conn.connection.host}`);
    await seedDatabaseIfEmpty();
  } catch (error) {
    console.warn(`⚠️ MongoDB ulanishida ogohlantirish: ${error.message}`);
    console.log('ℹ️ In-Memory Store rejimida xatosiz davom etmoqda.');
  }
};
