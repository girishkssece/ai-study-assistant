const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  connectRedis();
  const { rebuildAll } = require('./services/vectorStore');
  await rebuildAll();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start();