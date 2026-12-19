const dns = require('dns');
const mongoose = require('mongoose');
const settings = require('./settings');

async function connectDatabase() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is missing in environment variables.');
  }

  dns.setServers([settings.DNS_SERVER_PRIMARY, settings.DNS_SERVER_SECONDARY]);

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');
}

module.exports = connectDatabase;
