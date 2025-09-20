const { ethers } = require('ethers');
const { db } = require('../config/database');

class WalletService {
  constructor() {
    // Initialize provider with free tier options
    this.provider = this.initializeProvider();
  }

  /**
   * Initialize Ethereum provider with free tier fallbacks
   */
  initializeProvider() {
    // Try Alchemy free tier first (300M requests/month)
    if (process.env.ALCHEMY_API_KEY) {
      const alchemyUrl = `${process.env.SEPOLIA_RPC_URL || 'https://eth-sepolia.g.alchemy.com/v2/'}${process.env.ALCHEMY_API_KEY}`;
      console.log('✅ Using Alchemy free tier RPC');
      return new ethers.JsonRpcProvider(alchemyUrl);
    }
    
    // Fallback to Infura if available
    if (process.env.INFURA_API_KEY) {
      const infuraUrl = `${process.env.SEPOLIA_RPC_URL || 'https://sepolia.infura.io/v3/'}${process.env.INFURA_API_KEY}`;
      console.log('✅ Using Infura RPC');
      return new ethers.JsonRpcProvider(infuraUrl);
    }
    
    // Multiple public RPC fallbacks with better configuration
    const publicRpcs = [
      'https://ethereum-sepolia.blockpi.network/v1/rpc/public',
      'https://sepolia.gateway.tenderly.co',
      'https://rpc2.sepolia.org',
      'https://endpoints.omniatech.io/v1/eth/sepolia/public',
      'https://ethereum-sepolia.publicnode.com'
    ];
    
    console.log('⚠️  Using public RPC endpoint (may be slower and less reliable)');
    
    // Create a provider with more lenient quorum settings
    return new ethers.FallbackProvider(
      publicRpcs.map((url, index) => ({
        provider: new ethers.JsonRpcProvider(url),
        priority: index + 1,
        weight: 1,
        stallTimeout: 2000, // 2 second timeout
        maxRetries: 2
      })),
      1 // Require only 1 provider to respond (not all)
    );
  }

  /**
   * Generate a new wallet with mnemonic phrase
   * @returns {Object} Wallet details including address, mnemonic, and private key
   */
  async generateWallet() {
    try {
      // Create random wallet with mnemonic
      const wallet = ethers.Wallet.createRandom();
      
      // Connect to Sepolia provider
      const connectedWallet = wallet.connect(this.provider);
      
      const walletData = {
        address: wallet.address,
        mnemonic: wallet.mnemonic.phrase,
        privateKey: wallet.privateKey,
        publicKey: wallet.publicKey,
        createdAt: new Date().toISOString(),
        network: 'sepolia',
        balance: '0'
      };

      console.log(`Generated new wallet: ${wallet.address}`);
      
      return {
        success: true,
        data: walletData,
        message: 'Wallet generated successfully'
      };
    } catch (error) {
      console.error('Error generating wallet:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to generate wallet'
      };
    }
  }

  /**
   * Import wallet from mnemonic phrase
   * @param {string} mnemonic - The mnemonic phrase
   * @returns {Object} Imported wallet details
   */
  async importWalletFromMnemonic(mnemonic) {
    try {
      // Validate mnemonic
      if (!ethers.Mnemonic.isValidMnemonic(mnemonic)) {
        throw new Error('Invalid mnemonic phrase');
      }

      // Create wallet from mnemonic
      const wallet = ethers.Wallet.fromPhrase(mnemonic);
      const connectedWallet = wallet.connect(this.provider);

      // Get current balance
      const balance = await this.provider.getBalance(wallet.address);
      
      const walletData = {
        address: wallet.address,
        mnemonic: wallet.mnemonic.phrase,
        privateKey: wallet.privateKey,
        publicKey: wallet.publicKey,
        importedAt: new Date().toISOString(),
        network: 'sepolia',
        balance: ethers.formatEther(balance)
      };

      console.log(`Imported wallet: ${wallet.address}`);
      
      return {
        success: true,
        data: walletData,
        message: 'Wallet imported successfully'
      };
    } catch (error) {
      console.error('Error importing wallet:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to import wallet'
      };
    }
  }

  /**
   * Get wallet balance
   * @param {string} address - Wallet address
   * @returns {Object} Balance information
   */
  async getBalance(address) {
    try {
      // Validate address
      if (!ethers.isAddress(address)) {
        throw new Error('Invalid wallet address');
      }

      const balance = await this.provider.getBalance(address);
      const balanceInEth = ethers.formatEther(balance);
      
      // Get current ETH price for USD estimation (simplified)
      const ethPriceUSD = 2000; // Placeholder - in production, fetch from price API
      const balanceInUSD = (parseFloat(balanceInEth) * ethPriceUSD).toFixed(2);

      return {
        success: true,
        data: {
          address,
          balanceWei: balance.toString(),
          balanceEth: balanceInEth,
          balanceUSD: balanceInUSD,
          network: 'sepolia',
          updatedAt: new Date().toISOString()
        },
        message: 'Balance retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting balance:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get balance'
      };
    }
  }

  /**
   * Validate wallet address
   * @param {string} address - Address to validate
   * @returns {Object} Validation result
   */
  validateAddress(address) {
    try {
      const isValid = ethers.isAddress(address);
      return {
        success: true,
        data: {
          address,
          isValid,
          checksumAddress: isValid ? ethers.getAddress(address) : null
        },
        message: isValid ? 'Valid address' : 'Invalid address'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Address validation failed'
      };
    }
  }

  /**
   * Store wallet metadata in database (without sensitive data)
   * @param {string} address - Wallet address
   * @param {Object} metadata - Wallet metadata
   * @returns {Object} Storage result
   */
  async storeWalletMetadata(address, metadata) {
    try {
      const { db } = require('../config/database');
      
      const safeMetadata = {
        address,
        network: metadata.network || 'sepolia',
        createdAt: metadata.createdAt || new Date().toISOString(),
        // Never store private keys or mnemonics in the database
      };

      const result = await db.createWallet(safeMetadata);
      return result;
    } catch (error) {
      console.error('Error storing wallet metadata:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to store wallet metadata'
      };
    }
  }

  /**
   * Get network information
   * @returns {Object} Network details
   */
  async getNetworkInfo() {
    try {
      const network = await this.provider.getNetwork();
      const blockNumber = await this.provider.getBlockNumber();
      const gasPrice = await this.provider.getFeeData();

      return {
        success: true,
        data: {
          chainId: network.chainId.toString(),
          name: network.name,
          blockNumber,
          gasPrice: {
            gasPrice: gasPrice.gasPrice?.toString(),
            maxFeePerGas: gasPrice.maxFeePerGas?.toString(),
            maxPriorityFeePerGas: gasPrice.maxPriorityFeePerGas?.toString()
          }
        },
        message: 'Network info retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting network info:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get network info'
      };
    }
  }
}

module.exports = WalletService;