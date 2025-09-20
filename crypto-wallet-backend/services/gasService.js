const { ethers } = require('ethers');

class GasService {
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
      console.log('✅ Using Alchemy free tier for gas service');
      return new ethers.JsonRpcProvider(alchemyUrl);
    }
    
    // Fallback to Infura if available
    if (process.env.INFURA_API_KEY) {
      const infuraUrl = `${process.env.SEPOLIA_RPC_URL || 'https://sepolia.infura.io/v3/'}${process.env.INFURA_API_KEY}`;
      console.log('✅ Using Infura for gas service');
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
    
    console.log('⚠️  Using public RPC for gas service (may be slower)');
    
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
   * Get current gas fees with EIP-1559 support
   * @returns {Object} Gas fee information
   */
  async getCurrentGasFees() {
    try {
      const feeData = await this.provider.getFeeData();
      const block = await this.provider.getBlock('latest');
      
      // Calculate different speed tiers
      const baseFee = feeData.gasPrice || ethers.parseUnits('20', 'gwei');
      const maxPriorityFee = feeData.maxPriorityFeePerGas || ethers.parseUnits('2', 'gwei');
      
      // Define speed tiers with different priority fees
      const gasTiers = {
        slow: {
          maxFeePerGas: baseFee + ethers.parseUnits('1', 'gwei'),
          maxPriorityFeePerGas: ethers.parseUnits('1', 'gwei'),
          estimatedTime: '5-10 minutes',
          description: 'Cheapest option, slower confirmation'
        },
        standard: {
          maxFeePerGas: baseFee + ethers.parseUnits('2', 'gwei'),
          maxPriorityFeePerGas: ethers.parseUnits('2', 'gwei'),
          estimatedTime: '2-5 minutes',
          description: 'Balanced speed and cost'
        },
        fast: {
          maxFeePerGas: baseFee + ethers.parseUnits('4', 'gwei'),
          maxPriorityFeePerGas: ethers.parseUnits('4', 'gwei'),
          estimatedTime: '30 seconds - 2 minutes',
          description: 'Fastest confirmation, higher cost'
        }
      };

      return {
        success: true,
        data: {
          baseFeePerGas: baseFee.toString(),
          currentBlock: block.number,
          timestamp: new Date().toISOString(),
          network: 'sepolia',
          tiers: gasTiers,
          // Convert to readable format
          readable: {
            baseFeeGwei: ethers.formatUnits(baseFee, 'gwei'),
            slow: {
              maxFeeGwei: ethers.formatUnits(gasTiers.slow.maxFeePerGas, 'gwei'),
              priorityFeeGwei: ethers.formatUnits(gasTiers.slow.maxPriorityFeePerGas, 'gwei')
            },
            standard: {
              maxFeeGwei: ethers.formatUnits(gasTiers.standard.maxFeePerGas, 'gwei'),
              priorityFeeGwei: ethers.formatUnits(gasTiers.standard.maxPriorityFeePerGas, 'gwei')
            },
            fast: {
              maxFeeGwei: ethers.formatUnits(gasTiers.fast.maxFeePerGas, 'gwei'),
              priorityFeeGwei: ethers.formatUnits(gasTiers.fast.maxPriorityFeePerGas, 'gwei')
            }
          }
        },
        message: 'Gas fees retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting gas fees:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get gas fees'
      };
    }
  }

  /**
   * Estimate gas for a transaction
   * @param {string} from - Sender address
   * @param {string} to - Recipient address
   * @param {string} value - Amount in wei
   * @param {string} data - Transaction data (optional)
   * @returns {Object} Gas estimation
   */
  async estimateGas(from, to, value = '0', data = '0x') {
    try {
      // Validate addresses
      if (!ethers.isAddress(from) || !ethers.isAddress(to)) {
        throw new Error('Invalid from or to address');
      }

      const transaction = {
        from: ethers.getAddress(from),
        to: ethers.getAddress(to),
        value: value,
        data: data
      };

      // Estimate gas limit
      const gasLimit = await this.provider.estimateGas(transaction);
      const feeData = await this.provider.getFeeData();

      // Calculate costs for different tiers
      const gasFeesResult = await this.getCurrentGasFees();
      if (!gasFeesResult.success) {
        throw new Error('Failed to get current gas fees');
      }

      const gasTiers = gasFeesResult.data.tiers;
      const costs = {};

      for (const [tierName, tierData] of Object.entries(gasTiers)) {
        const totalCost = gasLimit * tierData.maxFeePerGas;
        costs[tierName] = {
          gasLimit: gasLimit.toString(),
          maxFeePerGas: tierData.maxFeePerGas.toString(),
          maxPriorityFeePerGas: tierData.maxPriorityFeePerGas.toString(),
          totalCostWei: totalCost.toString(),
          totalCostEth: ethers.formatEther(totalCost),
          totalCostGwei: ethers.formatUnits(totalCost, 'gwei'),
          estimatedTime: tierData.estimatedTime,
          description: tierData.description
        };
      }

      return {
        success: true,
        data: {
          transaction,
          gasLimit: gasLimit.toString(),
          gasLimitReadable: gasLimit.toString(),
          costs,
          timestamp: new Date().toISOString()
        },
        message: 'Gas estimation completed successfully'
      };
    } catch (error) {
      console.error('Error estimating gas:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to estimate gas'
      };
    }
  }

  /**
   * Calculate transaction cost in USD
   * @param {string} gasLimit - Gas limit
   * @param {string} gasPrice - Gas price in wei
   * @param {number} ethPriceUSD - Current ETH price in USD
   * @returns {Object} Cost calculation
   */
  calculateTransactionCostUSD(gasLimit, gasPrice, ethPriceUSD = 2000) {
    try {
      const totalCostWei = BigInt(gasLimit) * BigInt(gasPrice);
      const totalCostEth = ethers.formatEther(totalCostWei);
      const totalCostUSD = (parseFloat(totalCostEth) * ethPriceUSD).toFixed(6);

      return {
        success: true,
        data: {
          gasLimit,
          gasPrice,
          ethPriceUSD,
          totalCostWei: totalCostWei.toString(),
          totalCostEth,
          totalCostUSD,
          timestamp: new Date().toISOString()
        },
        message: 'Cost calculation completed'
      };
    } catch (error) {
      console.error('Error calculating cost:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to calculate cost'
      };
    }
  }

  /**
   * Get historical gas prices for analysis
   * @param {number} blocks - Number of recent blocks to analyze
   * @returns {Object} Historical gas data
   */
  async getHistoricalGasPrices(blocks = 10) {
    try {
      const latestBlock = await this.provider.getBlockNumber();
      const historicalData = [];

      for (let i = 0; i < blocks; i++) {
        const blockNumber = latestBlock - i;
        const block = await this.provider.getBlock(blockNumber);
        
        if (block) {
          historicalData.push({
            blockNumber,
            timestamp: new Date(block.timestamp * 1000).toISOString(),
            baseFeePerGas: block.baseFeePerGas?.toString() || '0',
            gasUsed: block.gasUsed.toString(),
            gasLimit: block.gasLimit.toString(),
            utilization: ((Number(block.gasUsed) / Number(block.gasLimit)) * 100).toFixed(2)
          });
        }
      }

      // Calculate averages
      const avgBaseFee = historicalData.reduce((sum, block) => {
        return sum + Number(ethers.formatUnits(block.baseFeePerGas, 'gwei'));
      }, 0) / historicalData.length;

      const avgUtilization = historicalData.reduce((sum, block) => {
        return sum + Number(block.utilization);
      }, 0) / historicalData.length;

      return {
        success: true,
        data: {
          blocks: historicalData,
          analysis: {
            averageBaseFeeGwei: avgBaseFee.toFixed(2),
            averageUtilization: avgUtilization.toFixed(2),
            blocksAnalyzed: historicalData.length,
            timeRange: `${blocks} blocks`
          },
          timestamp: new Date().toISOString()
        },
        message: 'Historical gas data retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting historical gas prices:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to get historical gas data'
      };
    }
  }

  /**
   * Suggest optimal gas settings based on network conditions
   * @param {string} urgency - 'low', 'medium', or 'high'
   * @returns {Object} Gas recommendations
   */
  async getGasRecommendations(urgency = 'medium') {
    try {
      const currentFees = await this.getCurrentGasFees();
      if (!currentFees.success) {
        throw new Error('Failed to get current gas fees');
      }

      const historicalData = await this.getHistoricalGasPrices(5);
      const networkBusy = historicalData.success && 
                         parseFloat(historicalData.data.analysis.averageUtilization) > 70;

      let recommendedTier;
      let explanation;

      switch (urgency.toLowerCase()) {
        case 'low':
          recommendedTier = 'slow';
          explanation = 'You have time to wait. Use slow settings to save on fees.';
          break;
        case 'high':
          recommendedTier = 'fast';
          explanation = 'Time-sensitive transaction. Use fast settings for quick confirmation.';
          break;
        default:
          recommendedTier = networkBusy ? 'standard' : 'slow';
          explanation = networkBusy 
            ? 'Network is busy. Standard speed recommended for reliable confirmation.'
            : 'Network is quiet. Slow speed should work fine and save fees.';
      }

      return {
        success: true,
        data: {
          recommendedTier,
          explanation,
          networkCondition: networkBusy ? 'busy' : 'quiet',
          gasTiers: currentFees.data.tiers,
          recommendation: currentFees.data.tiers[recommendedTier],
          timestamp: new Date().toISOString()
        },
        message: 'Gas recommendations generated successfully'
      };
    } catch (error) {
      console.error('Error generating gas recommendations:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to generate gas recommendations'
      };
    }
  }
}

module.exports = GasService;