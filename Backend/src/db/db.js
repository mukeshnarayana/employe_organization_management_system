const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the DATABASE_URL environment variable.
 * Throws an error if DATABASE_URL is missing or the connection fails.
 */
async function connectDB() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not defined in environment variables');
  }

  const connection = await mongoose.connect(databaseUrl);
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
}

module.exports = connectDB;
