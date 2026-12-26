require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dbAdapter = require('./database/dbAdapter');
const blockchainService = require('./services/blockchainService');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable Cross-Origin Resource Sharing
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'EcoLedger Smart E-Waste Management System API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    mysqlMode: dbAdapter.isLiveMySQL ? 'LIVE_MYSQL_8.0' : 'RESILIENT_RELATIONAL_ENGINE',
    mongoMode: mongoose.connection.readyState === 1 ? 'LIVE_MONGODB_ATLAS' : 'RESILIENT_DOCUMENT_STORE',
    blockchainMode: blockchainService.mode,
    blockchainConnected: blockchainService.isLiveConnected,
    chainId: blockchainService.chainId,
    contractAddress: blockchainService.contractAddress || null,
    explorerBaseUrl: blockchainService.explorerBaseUrl,
    blockchainNetwork: blockchainService.networkName,
  });
});

// API Routes
app.use('/api', apiRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Global Error]', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
});

async function startServer() {
  console.log('================================================================');
  console.log('   EcoLedger: Smart E-Waste Lifecycle & Disposal Management     ');
  console.log('================================================================');

  // 1. Initialize Hybrid Relational Layer
  await dbAdapter.init();

  // 2. Connect to Real EVM / Polygon Blockchain Contract
  await blockchainService.init();

  // 3. Connect to MongoDB Atlas if URI is provided
  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri && !mongoUri.includes('<password>')) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4000 });
      console.log('[MongoDB] Connected to live MongoDB Atlas M0 cluster.');
    } catch (err) {
      console.warn(`[MongoDB] Atlas connection failed (${err.message}). Activating Resilient Document Store.`);
    }
  } else {
    console.log('[MongoDB] MONGODB_URI not set. Running in Resilient Document Store Mode.');
  }

  // 3. Start Express HTTP Server
  app.listen(PORT, () => {
    console.log(`[EcoLedger API] Listening on http://localhost:${PORT}`);
    console.log(`[Health Endpoint] http://localhost:${PORT}/api/health`);
    console.log('================================================================');
  });
}

startServer().catch((err) => {
  console.error('[Fatal Boot Error]', err);
  process.exit(1);
});

module.exports = app;
