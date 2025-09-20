const { ethers } = require('ethers');
const { db } = require('../config/database');
const GasService = require('./gasService');

class TransactionService {
  constructor() {
    this.provider = this.initializeProvider();
    this.gasService = new GasService();
  }

  /**
   * Initialize Ethereum provider with free tier fallbacks
   */
  initializeProvider() {
    // Try Alchemy free tier first (300M requests/month)
    if (process.env.ALCHEMY_API_KEY) {
      const alchemyUrl = `${process.env.SEPOLIA_RPC_URL || 'https://eth-sepolia.g.alchemy.com/v2/'}${process.env.ALCHEMY_API_KEY}`;
      console.log('✅ Using Alchemy free tier for transaction service');
      return new ethers.JsonRpcProvider(alchemyUrl);
    }
    
    // Fallback to Infura if available
    if (process.env.INFURA_API_KEY) {
      const infuraUrl = `${process.env.SEPOLIA_RPC_URL || 'https://sepolia.infura.io/v3/'}${process.env.INFURA_API_KEY}`;
      console.log('✅ Using Infura for transaction service');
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
    
    console.log('⚠️  Using public RPC for transaction service');
    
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
   * Send ETH transaction on Sepolia network
   * @param {string} privateKey - Sender's private key
   * @param {string} to - Recipient address
   * @param {string} amount - Amount in ETH
   * @param {Object} gasSettings - Gas configuration
   * @returns {Object} Transaction result
   */
  async sendTransaction(privateKey, to, amount, gasSettings = {}) {
    try {
      // Validate inputs
      if (!privateKey || !to || !amount) {
        throw new Error('Missing required parameters: privateKey, to, or amount');
      }

      if (!ethers.isAddress(to)) {
        throw new Error('Invalid recipient address');
      }

      // Create wallet instance
      const wallet = new ethers.Wallet(privateKey, this.provider);
      const fromAddress = wallet.address;

      // Convert amount to wei
      const valueWei = ethers.parseEther(amount.toString());

      // Check balance
      const balance = await this.provider.getBalance(fromAddress);
      if (balance < valueWei) {
        throw new Error(`Insufficient balance. Available: ${ethers.formatEther(balance)} ETH`);
      }

      // Get gas estimation
      const gasEstimate = await this.gasService.estimateGas(fromAddress, to, valueWei.toString());
      if (!gasEstimate.success) {
        throw new Error('Failed to estimate gas: ' + gasEstimate.error);
      }

      // Use provided gas settings or default to standard
      const gasSpeed = gasSettings.speed || 'standard';
      const selectedGas = gasEstimate.data.costs[gasSpeed];

      if (!selectedGas) {
        throw new Error('Invalid gas speed setting');
      }

      // Check if user has enough ETH for gas + amount
      const totalCostWei = valueWei + BigInt(selectedGas.totalCostWei);
      if (balance < totalCostWei) {
        const shortfall = ethers.formatEther(totalCostWei - balance);
        throw new Error(`Insufficient balance for transaction + gas. Need additional ${shortfall} ETH`);
      }

      // Build transaction
      const transaction = {
        to: ethers.getAddress(to),
        value: valueWei,
        gasLimit: selectedGas.gasLimit,
        maxFeePerGas: selectedGas.maxFeePerGas,
        maxPriorityFeePerGas: selectedGas.maxPriorityFeePerGas,
        type: 2 // EIP-1559 transaction
      };

      // Sign and send transaction
      console.log('Sending transaction:', transaction);
      const txResponse = await wallet.sendTransaction(transaction);

      // Create transaction record
      const txRecord = {
        hash: txResponse.hash,
        from: fromAddress,
        to: ethers.getAddress(to),
        value: amount,
        valueWei: valueWei.toString(),
        gasLimit: selectedGas.gasLimit,
        maxFeePerGas: selectedGas.maxFeePerGas,
        maxPriorityFeePerGas: selectedGas.maxPriorityFeePerGas,
        estimatedCost: selectedGas.totalCostEth,
        gasSpeed: gasSpeed,
        status: 'pending',
        network: 'sepolia',
        timestamp: new Date().toISOString(),
        blockNumber: null,
        confirmations: 0
      };

      // Store transaction in database
      await this.storeTransaction(txRecord);

      return {
        success: true,
        data: {
          transaction: txRecord,
          txResponse: {
            hash: txResponse.hash,
            to: txResponse.to,
            value: ethers.formatEther(txResponse.value),
            gasLimit: txResponse.gasLimit?.toString(),
            gasPrice: txResponse.gasPrice?.toString(),
            nonce: txResponse.nonce,
            type: txResponse.type
          }
        },
        message: 'Transaction sent successfully'
      };

    } catch (error) {
      console.error('Error sending transaction:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to send transaction'
      };
    }
  }

  /**
   * Get transaction status and wait for confirmation
   * @param {string} txHash - Transaction hash
   * @param {number} confirmations - Number of confirmations to wait for
   * @returns {Object} Transaction status
   */
  async waitForTransaction(txHash, confirmations = 1) {
    try {
      console.log(`Waiting for transaction ${txHash} with ${confirmations} confirmations...`);
      
      const receipt = await this.provider.waitForTransaction(txHash, confirmations, 300000); // 5 min timeout
      
      if (receipt) {
        // Update transaction status in database
        await this.updateTransactionStatus(txHash, {
          status: receipt.status === 1 ? 'confirmed' : 'failed',
          blockNumber: receipt.blockNumber,
          confirmations: confirmations,
          gasUsed: receipt.gasUsed.toString(),
          effectiveGasPrice: receipt.gasPrice?.toString(),
          confirmedAt: new Date().toISOString()
        });

        return {
          success: true,
          data: {
            hash: receipt.hash,
            status: receipt.status === 1 ? 'confirmed' : 'failed',
            blockNumber: receipt.blockNumber,
            gasUsed: receipt.gasUsed.toString(),
            effectiveGasPrice: receipt.gasPrice?.toString(),
            confirmations: confirmations,
            explorerUrl: `https://sepolia.etherscan.io/tx/${receipt.hash}`
          },
          message: receipt.status === 1 ? 'Transaction confirmed' : 'Transaction failed'
        };
      }

      throw new Error('Transaction not found or timeout');

    } catch (error) {
      console.error('Error waiting for transaction:', error);
      
      // Update transaction as failed
      await this.updateTransactionStatus(txHash, {
        status: 'failed',
        error: error.message,
        failedAt: new Date().toISOString()
      });

      return {
        success: false,
        error: error.message,
        message: 'Transaction confirmation failed'
      };
    }
  }

  /**
   * Get transaction details from blockchain
   * @param {string} txHash - Transaction hash
   * @returns {Object} Transaction details
   */
  async getTransactionDetails(txHash) {
    try {
      const [tx, receipt] = await Promise.all([
        this.provider.getTransaction(txHash),
        this.provider.getTransactionReceipt(txHash)
      ]);

      if (!tx) {
        throw new Error('Transaction not found');
      }

      const currentBlock = await this.provider.getBlockNumber();
      const confirmations = receipt ? currentBlock - receipt.blockNumber + 1 : 0;

      return {
        success: true,
        data: {
          hash: tx.hash,
          from: tx.from,
          to: tx.to,
          value: ethers.formatEther(tx.value),
          valueWei: tx.value.toString(),
          gasLimit: tx.gasLimit.toString(),
          gasPrice: tx.gasPrice?.toString(),
          maxFeePerGas: tx.maxFeePerGas?.toString(),
          maxPriorityFeePerGas: tx.maxPriorityFeePerGas?.toString(),
          nonce: tx.nonce,
          type: tx.type,
          blockNumber: tx.blockNumber,
          blockHash: tx.blockHash,
          transactionIndex: tx.index,
          confirmations: confirmations,
          status: receipt ? (receipt.status === 1 ? 'confirmed' : 'failed') : 'pending',
          gasUsed: receipt?.gasUsed.toString(),
          effectiveGasPrice: receipt?.gasPrice?.toString(),
          explorerUrl: `https://sepolia.etherscan.io/tx/${tx.hash}`,
          timestamp: tx.blockNumber ? 
            new Date((await this.provider.getBlock(tx.blockNumber)).timestamp * 1000).toISOString() : 
            null
        },
        message: 'Transaction details retrieved successfully'
      };

    } catch (error) {
      console.error('Error getting transaction details:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get transaction details'
      };
    }
  }

  /**
   * Get transaction history for an address
   * @param {string} address - Wallet address
   * @param {number} limit - Number of transactions to retrieve
   * @returns {Object} Transaction history
   */
  async getTransactionHistory(address, limit = 50) {
    try {
      if (!ethers.isAddress(address)) {
        throw new Error('Invalid address');
      }

      const { db } = require('../config/database');
      const result = await db.getTransactionsByAddress(ethers.getAddress(address), limit);
      
      if (!result.success) {
        throw new Error('Failed to get transactions from database');
      }

      return {
        success: true,
        data: {
          address: ethers.getAddress(address),
          transactions: result.data,
          count: result.data.length,
          timestamp: new Date().toISOString()
        },
        message: 'Transaction history retrieved successfully'
      };

    } catch (error) {
      console.error('Error getting transaction history:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get transaction history'
      };
    }
  }

  /**
   * Store transaction in database
   * @param {Object} transaction - Transaction data
   * @returns {Object} Storage result
   */
  async storeTransaction(transaction) {
    try {
      const { db } = require('../config/database');
      const result = await db.createTransaction(transaction);
      
      console.log(`Transaction ${transaction.hash} stored in database`);
      return result;
    } catch (error) {
      console.error('Error storing transaction:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to store transaction'
      };
    }
  }

  /**
   * Update transaction status in database
   * @param {string} txHash - Transaction hash
   * @param {Object} updates - Updates to apply
   * @returns {Object} Update result
   */
  async updateTransactionStatus(txHash, updates) {
    try {
      const { db } = require('../config/database');
      const result = await db.updateTransaction(txHash, updates);
      
      console.log(`Transaction ${txHash} status updated:`, updates);
      return result;
    } catch (error) {
      console.error('Error updating transaction status:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to update transaction status'
      };
    }
  }

  /**
   * Cancel or replace a pending transaction
   * @param {string} privateKey - Wallet private key
   * @param {string} txHash - Transaction hash to replace
   * @param {Object} newGasSettings - New gas settings
   * @returns {Object} Cancellation result
   */
  async cancelTransaction(privateKey, txHash, newGasSettings) {
    try {
      const wallet = new ethers.Wallet(privateKey, this.provider);
      
      // Get original transaction
      const originalTx = await this.provider.getTransaction(txHash);
      if (!originalTx) {
        throw new Error('Original transaction not found');
      }

      if (originalTx.blockNumber) {
        throw new Error('Transaction already confirmed, cannot cancel');
      }

      // Create replacement transaction with higher gas price and same nonce
      const replacementTx = {
        to: wallet.address, // Send to self
        value: 0, // Zero value
        gasLimit: '21000', // Standard transfer gas limit
        maxFeePerGas: BigInt(newGasSettings.maxFeePerGas) * 110n / 100n, // 10% higher
        maxPriorityFeePerGas: BigInt(newGasSettings.maxPriorityFeePerGas) * 110n / 100n,
        nonce: originalTx.nonce, // Same nonce
        type: 2
      };

      const cancelTxResponse = await wallet.sendTransaction(replacementTx);

      return {
        success: true,
        data: {
          originalHash: txHash,
          replacementHash: cancelTxResponse.hash,
          message: 'Cancellation transaction sent'
        },
        message: 'Transaction cancellation initiated'
      };

    } catch (error) {
      console.error('Error canceling transaction:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to cancel transaction'
      };
    }
  }
}

module.exports = TransactionService;