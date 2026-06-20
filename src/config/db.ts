import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  const primaryUri = process.env.MONGO_URI;
  const localFallbackUri = 'mongodb://127.0.0.1:27017/premium-ecommerce';

  if (primaryUri) {
    try {
      console.log('Connecting to primary MongoDB Atlas...');
      const conn = await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: 5000 // 5 seconds timeout
      });
      console.log(`MongoDB Connected (Primary): ${conn.connection.host}`);
      return;
    } catch (error) {
      console.error(`Primary MongoDB connection failed: ${error instanceof Error ? error.message : error}`);
      console.log(`Attempting connection to local fallback MongoDB (${localFallbackUri})...`);
    }
  }

  try {
    const conn = await mongoose.connect(localFallbackUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`MongoDB Connected (Local Fallback): ${conn.connection.host}`);
  } catch (error) {
    console.error(`Local fallback MongoDB connection failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
};
