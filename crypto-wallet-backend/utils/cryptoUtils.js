const { ethers } = require('ethers');

class CryptoUtils {
  /**
   * Convert Wei to ETH with proper formatting
   */
  static weiToEth(wei, decimals = 6) {
    try {
      const eth = ethers.formatEther(wei);
      return parseFloat(eth).toFixed(decimals);
    } catch (error) {
      return '0';
    }
  }

  /**
   * Convert ETH to Wei
   */
  static ethToWei(eth) {
    try {
      return ethers.parseEther(eth.toString());
    } catch (error) {
      return BigInt(0);
    }
  }

  /**
   * Format currency with proper separators
   */
  static formatCurrency(amount, currency = 'ETH', decimals = 6) {
    try {
      const num = parseFloat(amount);
      return `${num.toLocaleString('en-US', { 
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals 
      })} ${currency}`;
    } catch (error) {
      return `0 ${currency}`;
    }
  }

  /**
   * Truncate address for display
   */
  static truncateAddress(address, startChars = 6, endChars = 4) {
    if (!address) return '';
    if (address.length <= startChars + endChars) return address;
    
    return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
  }

  /**
   * Generate QR code data for address
   */
  static generateQRData(address, amount = null, label = null) {
    let qrData = `ethereum:${address}`;
    
    const params = [];
    if (amount) params.push(`value=${ethers.parseEther(amount.toString())}`);
    if (label) params.push(`label=${encodeURIComponent(label)}`);
    
    if (params.length > 0) {
      qrData += `?${params.join('&')}`;
    }
    
    return qrData;
  }

  /**
   * Validate and format gas price
   */
  static formatGasPrice(gasPrice, unit = 'gwei') {
    try {
      const formatted = ethers.formatUnits(gasPrice, unit);
      return parseFloat(formatted).toFixed(2);
    } catch (error) {
      return '0';
    }
  }

  /**
   * Calculate transaction cost
   */
  static calculateTxCost(gasUsed, gasPrice) {
    try {
      const cost = BigInt(gasUsed) * BigInt(gasPrice);
      return ethers.formatEther(cost);
    } catch (error) {
      return '0';
    }
  }

  /**
   * Time formatting utilities
   */
  static formatTimeAgo(timestamp) {
    try {
      const now = new Date();
      const time = new Date(timestamp);
      const diffInSeconds = Math.floor((now - time) / 1000);
      
      if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
      return `${Math.floor(diffInSeconds / 86400)}d ago`;
    } catch (error) {
      return 'Unknown time';
    }
  }

  /**
   * Network-specific utilities
   */
  static getExplorerUrl(hash, type = 'tx', network = 'sepolia') {
    const explorers = {
      mainnet: 'https://etherscan.io',
      sepolia: 'https://sepolia.etherscan.io',
      goerli: 'https://goerli.etherscan.io'
    };
    
    const baseUrl = explorers[network] || explorers.sepolia;
    return `${baseUrl}/${type}/${hash}`;
  }

  /**
   * Educational content helpers
   */
  static getEducationalTooltip(term) {
    const tooltips = {
      'gas': 'Gas is the fee paid to miners for processing your transaction on the Ethereum network.',
      'gwei': 'Gwei is a unit of Ethereum. 1 ETH = 1,000,000,000 Gwei. Gas prices are typically measured in Gwei.',
      'mnemonic': 'A mnemonic phrase is a series of words that can be used to recover your wallet. Keep it secret and safe!',
      'private_key': 'Your private key is like a password for your wallet. Never share it with anyone!',
      'public_key': 'Your public key is derived from your private key and is safe to share.',
      'address': 'Your wallet address is like your bank account number - it\'s safe to share for receiving payments.',
      'wei': 'Wei is the smallest unit of Ethereum. 1 ETH = 1,000,000,000,000,000,000 Wei.',
      'nonce': 'A nonce is a number that ensures each transaction from your wallet is unique and processed in order.',
      'block': 'A block is a collection of transactions that have been confirmed and added to the blockchain.',
      'confirmation': 'Confirmations show how many blocks have been added after your transaction. More confirmations = more security.',
      'testnet': 'A testnet is a practice version of Ethereum where you can test transactions without using real money.'
    };
    
    return tooltips[term.toLowerCase()] || 'No explanation available for this term.';
  }

  /**
   * Security helpers
   */
  static maskSensitiveData(data, field) {
    if (!data || !data[field]) return data;
    
    const value = data[field];
    const masked = { ...data };
    
    if (field === 'privateKey') {
      masked[field] = value.slice(0, 6) + '*'.repeat(value.length - 10) + value.slice(-4);
    } else if (field === 'mnemonic') {
      const words = value.split(' ');
      masked[field] = words.map((word, index) => 
        index < 2 || index >= words.length - 2 ? word : '*'.repeat(word.length)
      ).join(' ');
    }
    
    return masked;
  }

  /**
   * Validation helpers
   */
  static isValidAmount(amount, maxAmount = null) {
    try {
      const num = parseFloat(amount);
      if (isNaN(num) || num <= 0) return false;
      if (maxAmount && num > maxAmount) return false;
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Network status helpers
   */
  static getNetworkStatus(blockTime, gasPrice) {
    let status = 'normal';
    let message = 'Network is operating normally';
    
    if (blockTime > 20) {
      status = 'slow';
      message = 'Network is experiencing delays';
    } else if (blockTime > 30) {
      status = 'congested';
      message = 'Network is heavily congested';
    }
    
    const gasPriceGwei = this.formatGasPrice(gasPrice);
    if (parseFloat(gasPriceGwei) > 50) {
      status = 'expensive';
      message = 'Gas prices are currently high';
    }
    
    return { status, message };
  }

  /**
   * Error message helpers
   */
  static getUserFriendlyError(error) {
    const errorMessages = {
      'insufficient funds': 'You don\'t have enough ETH for this transaction.',
      'invalid address': 'The address you entered is not valid.',
      'network error': 'Unable to connect to the Ethereum network. Please check your connection.',
      'transaction failed': 'Your transaction was rejected by the network.',
      'gas too low': 'Gas price is too low. Try increasing the gas price.',
      'nonce too low': 'This transaction has already been processed.',
      'replacement underpriced': 'Gas price is too low to replace the existing transaction.'
    };
    
    const errorString = error.toString().toLowerCase();
    
    for (const [key, message] of Object.entries(errorMessages)) {
      if (errorString.includes(key)) {
        return message;
      }
    }
    
    return 'An unexpected error occurred. Please try again.';
  }

  /**
   * Performance helpers
   */
  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Local storage helpers (for frontend use)
   */
  static secureLocalStorage = {
    set: (key, value, encrypt = true) => {
      try {
        const data = encrypt ? btoa(JSON.stringify(value)) : JSON.stringify(value);
        localStorage.setItem(key, data);
        return true;
      } catch (error) {
        console.error('Error saving to local storage:', error);
        return false;
      }
    },
    
    get: (key, decrypt = true) => {
      try {
        const data = localStorage.getItem(key);
        if (!data) return null;
        
        return decrypt ? JSON.parse(atob(data)) : JSON.parse(data);
      } catch (error) {
        console.error('Error reading from local storage:', error);
        return null;
      }
    },
    
    remove: (key) => {
      try {
        localStorage.removeItem(key);
        return true;
      } catch (error) {
        console.error('Error removing from local storage:', error);
        return false;
      }
    }
  };
}

module.exports = CryptoUtils;