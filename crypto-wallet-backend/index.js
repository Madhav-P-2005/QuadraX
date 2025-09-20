const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import Firebase service (this will initialize Firebase)
const { firebaseService } = require('./services/firebaseService');

const WalletService = require('./services/walletService');
const GasService = require('./services/gasService');
const TransactionService = require('./services/transactionService');
const BlockchainQueryService = require('./services/blockchainQueryService');
const DatabaseModels = require('./models/databaseModels');

const authRoutes = require('./routes/authRoutes');

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests from localhost with any port
    if (!origin || /^https?:\/\/localhost(:\d+)?$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  }
});

app.use('/api/', limiter);

// Service instances
const walletService = new WalletService();
const gasService = new GasService();
const transactionService = new TransactionService();
const queryService = new BlockchainQueryService();
const dbModels = new DatabaseModels();

// Middleware for request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API Routes

/**
 * @route GET /api/network
 * @desc Get network information
 */
app.get('/api/network', async (req, res) => {
  try {
    const networkInfo = await walletService.getNetworkInfo();
    res.json(networkInfo);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get network information'
    });
  }
});

/**
 * @route POST /api/wallet/create
 * @desc Generate a new wallet
 */
app.post('/api/wallet/create', async (req, res) => {
  try {
    const wallet = await walletService.generateWallet();
    
    if (wallet.success) {
      // Store wallet metadata (without sensitive data)
      await walletService.storeWalletMetadata(wallet.data.address, wallet.data);
    }
    
    res.json(wallet);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to create wallet'
    });
  }
});

/**
 * @route POST /api/wallet/import
 * @desc Import wallet from mnemonic
 */
app.post('/api/wallet/import', async (req, res) => {
  try {
    const { mnemonic } = req.body;
    
    if (!mnemonic) {
      return res.status(400).json({
        success: false,
        error: 'Mnemonic phrase is required',
        message: 'Please provide a mnemonic phrase'
      });
    }
    
    const wallet = await walletService.importWalletFromMnemonic(mnemonic);
    
    if (wallet.success) {
      // Store wallet metadata
      await walletService.storeWalletMetadata(wallet.data.address, wallet.data);
    }
    
    res.json(wallet);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to import wallet'
    });
  }
});

/**
 * @route GET /api/wallet/:address/balance
 * @desc Get wallet balance
 */
app.get('/api/wallet/:address/balance', async (req, res) => {
  try {
    const { address } = req.params;
    const balance = await walletService.getBalance(address);
    res.json(balance);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get balance'
    });
  }
});

/**
 * @route POST /api/wallet/validate
 * @desc Validate wallet address
 */
app.post('/api/wallet/validate', async (req, res) => {
  try {
    const { address } = req.body;
    
    if (!address) {
      return res.status(400).json({
        success: false,
        error: 'Address is required',
        message: 'Please provide an address to validate'
      });
    }
    
    const validation = walletService.validateAddress(address);
    res.json(validation);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to validate address'
    });
  }
});

/**
 * @route GET /api/gas/current
 * @desc Get current gas fees
 */
app.get('/api/gas/current', async (req, res) => {
  try {
    const gasFees = await gasService.getCurrentGasFees();
    res.json(gasFees);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get gas fees'
    });
  }
});

/**
 * @route POST /api/gas/estimate
 * @desc Estimate gas for transaction
 */
app.post('/api/gas/estimate', async (req, res) => {
  try {
    const { from, to, value, data } = req.body;
    
    if (!from || !to) {
      return res.status(400).json({
        success: false,
        error: 'From and to addresses are required',
        message: 'Please provide from and to addresses'
      });
    }
    
    const gasEstimate = await gasService.estimateGas(from, to, value, data);
    res.json(gasEstimate);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to estimate gas'
    });
  }
});

/**
 * @route GET /api/gas/recommendations
 * @desc Get gas recommendations
 */
app.get('/api/gas/recommendations', async (req, res) => {
  try {
    const { urgency } = req.query;
    const recommendations = await gasService.getGasRecommendations(urgency);
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get gas recommendations'
    });
  }
});

/**
 * @route GET /api/gas/history
 * @desc Get historical gas prices
 */
app.get('/api/gas/history', async (req, res) => {
  try {
    const { blocks } = req.query;
    const blockCount = blocks ? parseInt(blocks) : 10;
    const history = await gasService.getHistoricalGasPrices(blockCount);
    res.json(history);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get gas history'
    });
  }
});

/**
 * @route POST /api/transaction/send
 * @desc Send transaction
 */
app.post('/api/transaction/send', async (req, res) => {
  try {
    const { privateKey, to, amount, gasSettings } = req.body;
    
    if (!privateKey || !to || !amount) {
      return res.status(400).json({
        success: false,
        error: 'Private key, recipient address, and amount are required',
        message: 'Please provide all required transaction parameters'
      });
    }
    
    const transaction = await transactionService.sendTransaction(privateKey, to, amount, gasSettings);
    res.json(transaction);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to send transaction'
    });
  }
});

/**
 * @route GET /api/transaction/:hash
 * @desc Get transaction details
 */
app.get('/api/transaction/:hash', async (req, res) => {
  try {
    const { hash } = req.params;
    const transaction = await transactionService.getTransactionDetails(hash);
    res.json(transaction);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get transaction details'
    });
  }
});

/**
 * @route POST /api/transaction/:hash/wait
 * @desc Wait for transaction confirmation
 */
app.post('/api/transaction/:hash/wait', async (req, res) => {
  try {
    const { hash } = req.params;
    const { confirmations } = req.body;
    
    const result = await transactionService.waitForTransaction(hash, confirmations || 1);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to wait for transaction confirmation'
    });
  }
});

/**
 * @route GET /api/transaction/history/:address
 * @desc Get transaction history for address
 */
app.get('/api/transaction/history/:address', async (req, res) => {
  try {
    const { address } = req.params;
    const { limit } = req.query;
    
    const history = await transactionService.getTransactionHistory(address, limit ? parseInt(limit) : 50);
    res.json(history);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get transaction history'
    });
  }
});

/**
 * @route GET /api/blockchain/blocks
 * @desc Get recent blocks
 */
app.get('/api/blockchain/blocks', async (req, res) => {
  try {
    const { count } = req.query;
    const blocks = await queryService.getRecentBlocks(count ? parseInt(count) : 10);
    res.json(blocks);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get recent blocks'
    });
  }
});

/**
 * @route GET /api/blockchain/stats
 * @desc Get network statistics
 */
app.get('/api/blockchain/stats', async (req, res) => {
  try {
    const stats = await queryService.getNetworkStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to get network statistics'
    });
  }
});

/**
 * @route POST /api/blockchain/batch-query
 * @desc Batch query multiple addresses
 */
app.post('/api/blockchain/batch-query', async (req, res) => {
  try {
    const { addresses } = req.body;
    
    if (!addresses || !Array.isArray(addresses)) {
      return res.status(400).json({
        success: false,
        error: 'Addresses array is required',
        message: 'Please provide an array of addresses to query'
      });
    }
    
    const result = await queryService.batchQuery(addresses);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to complete batch query'
    });
  }
});

/**
 * @route POST /api/blockchain/search-transactions
 * @desc Search transactions for an address
 */
app.post('/api/blockchain/search-transactions', async (req, res) => {
  try {
    const { address, fromBlock, toBlock } = req.body;
    
    if (!address) {
      return res.status(400).json({
        success: false,
        error: 'Address is required',
        message: 'Please provide an address to search transactions for'
      });
    }
    
    const result = await queryService.searchTransactions(address, fromBlock, toBlock);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to search transactions'
    });
  }
});

// Authentication Routes
app.use('/auth', authRoutes);

// Handle preflight requests for all routes
app.options('*', (req, res) => {
  const origin = process.env.NODE_ENV === 'production' 
    ? ['https://your-frontend-domain.com'] 
    : ['http://localhost:3000', 'http://localhost:3001'];

  res.header('Access-Control-Allow-Origin', origin[0]);
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.sendStatus(200);
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  const origin = process.env.NODE_ENV === 'production' 
    ? ['https://your-frontend-domain.com'] 
    : ['http://localhost:3000', 'http://localhost:3001'];

  res.header('Access-Control-Allow-Origin', origin[0]);
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.status(500).json({
    success: false,
    error: error.message,
    message: 'An unexpected error occurred'
  });
});

// 404 handler
app.use('*', (req, res) => {
  const origin = process.env.NODE_ENV === 'production' 
    ? ['https://your-frontend-domain.com'] 
    : ['http://localhost:3000', 'http://localhost:3001'];

  res.header('Access-Control-Allow-Origin', origin[0]);
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.status(404).json({
    success: false,
    error: 'Not found',
    message: 'The requested endpoint does not exist'
  });
});

const PORT = process.env.PORT || 3003; // Changed default from 3001 to 3003

app.listen(PORT, () => {
  console.log(`🚀 Crypto Wallet Backend Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Network: Ethereum Sepolia Testnet`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
});

module.exports = app;