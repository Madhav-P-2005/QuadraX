-- Crypto Wallet Backend - Supabase Schema Migration

-- Wallets table
CREATE TABLE IF NOT EXISTS wallets (
  id BIGSERIAL PRIMARY KEY,
  address TEXT UNIQUE NOT NULL,
  network TEXT DEFAULT 'sepolia',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_accessed TIMESTAMPTZ DEFAULT NOW(),
  transaction_count INTEGER DEFAULT 0,
  total_volume TEXT DEFAULT '0'
);

-- Auth events table (signup/signin/logout analytics)
CREATE TABLE IF NOT EXISTS auth_events (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL, -- signup | signin | logout
  email TEXT,
  user_id TEXT, -- Firebase UID if available
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id BIGSERIAL PRIMARY KEY,
  hash TEXT UNIQUE NOT NULL,
  from_address TEXT NOT NULL,
  to_address TEXT NOT NULL,
  value TEXT NOT NULL,
  value_wei TEXT NOT NULL,
  gas_limit TEXT,
  max_fee_per_gas TEXT,
  max_priority_fee_per_gas TEXT,
  gas_used TEXT,
  effective_gas_price TEXT,
  status TEXT DEFAULT 'pending',
  network TEXT DEFAULT 'sepolia',
  block_number BIGINT,
  confirmations INTEGER DEFAULT 0,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Gas prices table
CREATE TABLE IF NOT EXISTS gas_prices (
  id BIGSERIAL PRIMARY KEY,
  base_fee_per_gas TEXT,
  slow_max_fee TEXT,
  slow_priority_fee TEXT,
  standard_max_fee TEXT,
  standard_priority_fee TEXT,
  fast_max_fee TEXT,
  fast_priority_fee TEXT,
  block_number BIGINT,
  network TEXT DEFAULT 'sepolia',
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- User wallets relationship table (for Firebase Auth integration)
CREATE TABLE IF NOT EXISTS user_wallets (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL, -- Firebase UID
  wallet_address TEXT NOT NULL,
  linked_at TIMESTAMPTZ DEFAULT NOW(),
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, wallet_address)
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_transactions_from ON transactions(from_address);
CREATE INDEX IF NOT EXISTS idx_transactions_to ON transactions(to_address);
CREATE INDEX IF NOT EXISTS idx_transactions_timestamp ON transactions(timestamp);
CREATE INDEX IF NOT EXISTS idx_gas_prices_timestamp ON gas_prices(timestamp);
CREATE INDEX IF NOT EXISTS idx_user_wallets_user_id ON user_wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_user_wallets_wallet_address ON user_wallets(wallet_address);
CREATE INDEX IF NOT EXISTS idx_user_wallets_primary ON user_wallets(user_id, is_primary);
CREATE INDEX IF NOT EXISTS idx_auth_events_created_at ON auth_events(created_at);
