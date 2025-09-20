const { ethers } = require('ethers');
const { db } = require('../config/database');

class BlockchainQueryService {
  constructor() {
    this.provider = this.initializeProvider();
  }

  /**
   * Initialize Ethereum provider with free tier fallbacks
   */
  initializeProvider() {
    // Try Alchemy free tier first (300M requests/month)
    if (process.env.ALCHEMY_API_KEY) {
      const alchemyUrl = `${process.env.SEPOLIA_RPC_URL || 'https://eth-sepolia.g.alchemy.com/v2/'}${process.env.ALCHEMY_API_KEY}`;
      console.log('✅ Using Alchemy free tier for blockchain queries');
      return new ethers.JsonRpcProvider(alchemyUrl);
    }
    
    // Fallback to Infura if available
    if (process.env.INFURA_API_KEY) {
      const infuraUrl = `${process.env.SEPOLIA_RPC_URL || 'https://sepolia.infura.io/v3/'}${process.env.INFURA_API_KEY}`;
      console.log('✅ Using Infura for blockchain queries');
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
    
    console.log('⚠️  Using public RPC for blockchain queries');
    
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
   * Get detailed balance information for an address
   * @param {string} address - Wallet address
   * @returns {Object} Balance information
   */
  async getBalanceDetails(address) {
    try {
      if (!ethers.isAddress(address)) {
        throw new Error('Invalid address');
      }

      const checksumAddress = ethers.getAddress(address);
      
      // Get balance and network info in parallel
      const [balance, network, blockNumber] = await Promise.all([
        this.provider.getBalance(checksumAddress),
        this.provider.getNetwork(),
        this.provider.getBlockNumber()
      ]);

      const balanceEth = ethers.formatEther(balance);
      
      // Simulate ETH price (in production, fetch from price API)
      const ethPriceUSD = 2000; // Placeholder
      const balanceUSD = (parseFloat(balanceEth) * ethPriceUSD).toFixed(2);

      return {
        success: true,
        data: {
          address: checksumAddress,
          balance: {
            wei: balance.toString(),
            eth: balanceEth,
            usd: balanceUSD
          },
          network: {
            name: network.name,
            chainId: network.chainId.toString(),
            currentBlock: blockNumber
          },
          lastUpdated: new Date().toISOString()
        },
        message: 'Balance retrieved successfully'
      };

    } catch (error) {
      console.error('Error getting balance details:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get balance details'
      };
    }
  }

  /**
   * Get transaction count (nonce) for an address
   * @param {string} address - Wallet address
   * @returns {Object} Transaction count
   */
  async getTransactionCount(address) {
    try {
      if (!ethers.isAddress(address)) {
        throw new Error('Invalid address');
      }

      const checksumAddress = ethers.getAddress(address);
      const [pendingCount, confirmedCount] = await Promise.all([
        this.provider.getTransactionCount(checksumAddress, 'pending'),
        this.provider.getTransactionCount(checksumAddress, 'latest')
      ]);

      return {
        success: true,
        data: {
          address: checksumAddress,
          pending: pendingCount,
          confirmed: confirmedCount,
          pendingTransactions: pendingCount - confirmedCount,
          nextNonce: pendingCount
        },
        message: 'Transaction count retrieved successfully'
      };

    } catch (error) {
      console.error('Error getting transaction count:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get transaction count'
      };
    }
  }

  /**
   * Get recent blocks information
   * @param {number} count - Number of recent blocks to fetch
   * @returns {Object} Block information
   */
  async getRecentBlocks(count = 10) {
    try {
      const latestBlockNumber = await this.provider.getBlockNumber();
      const blocks = [];

      // Fetch recent blocks in parallel
      const blockPromises = [];
      for (let i = 0; i < count; i++) {
        const blockNumber = latestBlockNumber - i;
        blockPromises.push(this.provider.getBlock(blockNumber));
      }

      const blockResults = await Promise.all(blockPromises);

      for (const block of blockResults) {
        if (block) {
          blocks.push({
            number: block.number,
            hash: block.hash,
            timestamp: new Date(block.timestamp * 1000).toISOString(),
            gasUsed: block.gasUsed.toString(),
            gasLimit: block.gasLimit.toString(),
            baseFeePerGas: block.baseFeePerGas?.toString() || '0',
            transactionCount: block.transactions.length,
            utilization: ((Number(block.gasUsed) / Number(block.gasLimit)) * 100).toFixed(2) + '%'
          });
        }
      }

      return {
        success: true,
        data: {
          latestBlock: latestBlockNumber,
          blocks: blocks,
          count: blocks.length
        },
        message: 'Recent blocks retrieved successfully'
      };

    } catch (error) {
      console.error('Error getting recent blocks:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get recent blocks'
      };
    }
  }

  /**
   * Search for transactions involving an address
   * @param {string} address - Address to search for
   * @param {number} fromBlock - Starting block number
   * @param {number} toBlock - Ending block number (default: latest)
   * @returns {Object} Transaction search results
   */
  async searchTransactions(address, fromBlock = 0, toBlock = 'latest') {
    try {
      if (!ethers.isAddress(address)) {
        throw new Error('Invalid address');
      }

      const checksumAddress = ethers.getAddress(address);
      
      // Note: This is a simplified version. In production, you'd use:
      // 1. Event filters for contract interactions
      // 2. External APIs like Etherscan for full transaction history
      // 3. Graph Protocol for indexing
      
      const latestBlock = await this.provider.getBlockNumber();
      const endBlock = toBlock === 'latest' ? latestBlock : toBlock;
      
      // For demo purposes, we'll check the last 100 blocks
      const searchRange = Math.min(100, endBlock - fromBlock);
      const transactions = [];

      for (let i = 0; i < searchRange; i++) {
        const blockNumber = endBlock - i;
        try {
          const block = await this.provider.getBlock(blockNumber, true);
          
          if (block && block.transactions) {
            for (const tx of block.transactions) {
              if (tx.from === checksumAddress || tx.to === checksumAddress) {
                transactions.push({
                  hash: tx.hash,
                  from: tx.from,
                  to: tx.to,
                  value: ethers.formatEther(tx.value),
                  gasPrice: tx.gasPrice?.toString(),
                  gasLimit: tx.gasLimit.toString(),
                  blockNumber: tx.blockNumber,
                  timestamp: new Date(block.timestamp * 1000).toISOString(),
                  type: tx.from === checksumAddress ? 'sent' : 'received'
                });
              }
            }
          }
        } catch (blockError) {
          console.warn(`Error fetching block ${blockNumber}:`, blockError.message);
        }
      }

      return {
        success: true,
        data: {
          address: checksumAddress,
          transactions: transactions.slice(0, 50), // Limit to 50 transactions
          searchRange: {
            fromBlock,
            toBlock: endBlock,
            blocksSearched: searchRange
          },
          count: transactions.length
        },
        message: 'Transaction search completed'
      };

    } catch (error) {
      console.error('Error searching transactions:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to search transactions'
      };
    }
  }

  /**
   * Get network statistics and health
   * @returns {Object} Network statistics
   */
  async getNetworkStats() {
    try {
      const [network, blockNumber, feeData] = await Promise.all([
        this.provider.getNetwork(),
        this.provider.getBlockNumber(),
        this.provider.getFeeData()
      ]);

      // Get recent blocks for analysis
      const recentBlocks = await this.getRecentBlocks(10);
      
      let avgBlockTime = 0;
      let avgGasUsed = 0;
      
      if (recentBlocks.success && recentBlocks.data.blocks.length > 1) {
        const blocks = recentBlocks.data.blocks;
        
        // Calculate average block time
        let totalTime = 0;
        for (let i = 0; i < blocks.length - 1; i++) {
          const timeDiff = new Date(blocks[i].timestamp) - new Date(blocks[i + 1].timestamp);
          totalTime += timeDiff;
        }
        avgBlockTime = totalTime / (blocks.length - 1) / 1000; // Convert to seconds
        
        // Calculate average gas used
        avgGasUsed = blocks.reduce((sum, block) => sum + Number(block.gasUsed), 0) / blocks.length;
      }

      return {
        success: true,
        data: {
          network: {
            name: network.name,
            chainId: network.chainId.toString(),
            ensAddress: network.ensAddress
          },
          currentBlock: blockNumber,
          gasInfo: {
            gasPrice: feeData.gasPrice?.toString(),
            maxFeePerGas: feeData.maxFeePerGas?.toString(),
            maxPriorityFeePerGas: feeData.maxPriorityFeePerGas?.toString()
          },
          performance: {
            averageBlockTime: Math.round(avgBlockTime),
            averageGasUsed: Math.round(avgGasUsed).toString()
          },
          timestamp: new Date().toISOString()
        },
        message: 'Network statistics retrieved successfully'
      };

    } catch (error) {
      console.error('Error getting network stats:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get network statistics'
      };
    }
  }

  /**
   * Check if an address is a contract
   * @param {string} address - Address to check
   * @returns {Object} Contract check result
   */
  async isContract(address) {
    try {
      if (!ethers.isAddress(address)) {
        throw new Error('Invalid address');
      }

      const checksumAddress = ethers.getAddress(address);
      const code = await this.provider.getCode(checksumAddress);
      
      const isContractAddress = code !== '0x';

      return {
        success: true,
        data: {
          address: checksumAddress,
          isContract: isContractAddress,
          codeSize: code.length,
          type: isContractAddress ? 'contract' : 'externally_owned_account'
        },
        message: 'Contract check completed'
      };

    } catch (error) {
      console.error('Error checking if address is contract:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to check contract status'
      };
    }
  }

  /**
   * Get multiple addresses data in batch
   * @param {Array} addresses - Array of addresses
   * @returns {Object} Batch query result
   */
  async batchQuery(addresses) {
    try {
      if (!Array.isArray(addresses) || addresses.length === 0) {
        throw new Error('Invalid addresses array');
      }

      // Validate all addresses
      const validAddresses = addresses.filter(addr => ethers.isAddress(addr))
                                     .map(addr => ethers.getAddress(addr));

      if (validAddresses.length === 0) {
        throw new Error('No valid addresses provided');
      }

      // Batch query balances
      const balancePromises = validAddresses.map(addr => this.provider.getBalance(addr));
      const contractPromises = validAddresses.map(addr => this.provider.getCode(addr));
      const noncePromises = validAddresses.map(addr => this.provider.getTransactionCount(addr));

      const [balances, codes, nonces] = await Promise.all([
        Promise.all(balancePromises),
        Promise.all(contractPromises),
        Promise.all(noncePromises)
      ]);

      const results = validAddresses.map((address, index) => ({
        address,
        balance: {
          wei: balances[index].toString(),
          eth: ethers.formatEther(balances[index])
        },
        isContract: codes[index] !== '0x',
        transactionCount: nonces[index]
      }));

      return {
        success: true,
        data: {
          results,
          count: results.length,
          invalidAddresses: addresses.length - validAddresses.length
        },
        message: 'Batch query completed successfully'
      };

    } catch (error) {
      console.error('Error in batch query:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to complete batch query'
      };
    }
  }

  /**
   * Monitor address for new transactions
   * @param {string} address - Address to monitor
   * @param {Function} callback - Callback function for new transactions
   * @returns {Object} Monitoring setup result
   */
  async monitorAddress(address, callback) {
    try {
      if (!ethers.isAddress(address)) {
        throw new Error('Invalid address');
      }

      const checksumAddress = ethers.getAddress(address);
      
      // Set up event listeners for incoming and outgoing transactions
      const filter = {
        address: checksumAddress
      };

      // Listen for new blocks and check for transactions
      const listener = async (blockNumber) => {
        try {
          const block = await this.provider.getBlock(blockNumber, true);
          
          if (block && block.transactions) {
            const relevantTxs = block.transactions.filter(tx => 
              tx.from === checksumAddress || tx.to === checksumAddress
            );

            if (relevantTxs.length > 0) {
              callback({
                blockNumber,
                transactions: relevantTxs.map(tx => ({
                  hash: tx.hash,
                  from: tx.from,
                  to: tx.to,
                  value: ethers.formatEther(tx.value),
                  type: tx.from === checksumAddress ? 'sent' : 'received'
                }))
              });
            }
          }
        } catch (error) {
          console.error('Error in block listener:', error);
        }
      };

      this.provider.on('block', listener);

      return {
        success: true,
        data: {
          address: checksumAddress,
          monitoring: true,
          listener: listener
        },
        message: 'Address monitoring started'
      };

    } catch (error) {
      console.error('Error setting up address monitoring:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to start address monitoring'
      };
    }
  }
}

module.exports = BlockchainQueryService;