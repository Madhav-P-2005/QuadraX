# CryptoWallet Backend - Production Ready

A complete crypto wallet backend with Firebase authentication, Supabase database, and Ethereum blockchain integration.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your Firebase service account key

# Run database migrations
npm run migrate

# Start the server
npm start
```

## 📁 Project Structure

```
crypto-wallet-backend/
├── config/
│   ├── firebaseConfig.js      # Firebase configuration
│   └── database.js            # Supabase configuration
├── middleware/
│   └── authMiddleware.js      # Firebase authentication middleware
├── models/
│   └── databaseModels.js      # Database operations
├── routes/
│   └── authRoutes.js          # Authentication routes
├── services/
│   ├── walletService.js       # Wallet operations
│   ├── gasService.js          # Gas fee management
│   ├── transactionService.js  # Transaction handling
│   ├── blockchainQueryService.js # Blockchain queries
│   └── firebaseService.js     # Firebase Admin SDK
├── utils/
│   ├── errorHandler.js        # Error handling utilities
│   └── cryptoUtils.js         # Crypto utility functions
├── scripts/
│   ├── migrate.sql           # Database schema
│   └── runMigration.js       # Migration runner
├── index.js                  # Main server file
├── package.json
└── .env                      # Environment configuration
```

## 🔐 Authentication

The backend uses Firebase Authentication for secure user management:

### Protected Endpoints
- `GET /auth/me` - Get user profile
- `PUT /auth/profile` - Update user profile
- `POST /auth/wallet/link` - Link wallet to user
- `GET /auth/wallet` - Get user's wallets

### Wallet Endpoints
- `POST /api/wallet/create` - Create new wallet
- `GET /api/wallet/{address}/balance` - Get balance
- `POST /api/wallet/validate` - Validate address

### Transaction Endpoints
- `POST /api/transaction/send` - Send transaction
- `GET /api/transaction/{hash}` - Get transaction details
- `GET /api/transaction/history/{address}` - Transaction history

### Blockchain Endpoints
- `GET /api/network` - Network information
- `GET /api/gas/current` - Current gas fees
- `GET /api/blockchain/blocks` - Recent blocks
- `GET /api/blockchain/stats` - Network statistics

## 🔧 Configuration

### Environment Variables
```env
# Blockchain
ALCHEMY_API_KEY=your_alchemy_key

# Database
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key

# Authentication
FIREBASE_SERVICE_ACCOUNT_KEY=your_firebase_key

# Security
JWT_SECRET=your_jwt_secret
```

## 🚀 Deployment

### Production Setup
1. Set `NODE_ENV=production`
2. Configure production database
3. Set up proper CORS origins
4. Enable HTTPS
5. Configure rate limiting

### Free Tier Services Used
- **Alchemy**: 300M blockchain requests/month
- **Supabase**: 500MB database, 50MB file storage
- **Firebase**: Authentication with generous free tier

## 🛡️ Security Features

- Firebase JWT token verification
- Rate limiting (100 requests/15min)
- Input validation and sanitization
- CORS protection
- Helmet.js security headers
- Private key protection (client-side only)

## 📊 Database Schema

### Tables Created:
- `wallets` - Wallet metadata
- `transactions` - Transaction records
- `gas_prices` - Gas price history
- `user_wallets` - User-wallet relationships

## 🧪 Testing

```bash
# Run all tests
npm test

# Test Firebase integration
node test-firebase.js

# Health check
curl http://localhost:3001/health
```

## 🤝 API Usage

### Frontend Integration Example:
```javascript
// Get Firebase ID token
const user = auth.currentUser;
const token = await user.getIdToken();

// Call protected API
const response = await fetch('/auth/me', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

## 📝 License

MIT License - Free to use for hackathons and projects.

---

**Built with ❤️ for Team Quadrax - Hackathon Ready! 🚀**
