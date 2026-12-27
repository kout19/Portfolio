const mongoose = require('mongoose');

async function UserDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(uri, {
    dbName: 'userDB',
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  console.log('Connected to user MongoDB');
}

module.exports = UserDB;