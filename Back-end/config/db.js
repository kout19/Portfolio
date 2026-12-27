const mongoose = require('mongoose');

async function runDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(uri, {
    dbName: 'contacts',
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  console.log('Connected to MongoDB');
}

module.exports = runDB;