const { db } = require('../config/database');

class DatabaseModels {
  constructor() {
    this.db = db;
  }

  /**
   * Wallet model operations
   */
  async createWallet(walletData) {
    return await this.db.createWallet(walletData);
  }

  async getWallet(address) {
    return await this.db.getWallet(address);
  }

  async updateWalletLastAccessed(address) {
    return await this.db.updateWalletLastAccessed(address);
  }

  /**
   * Transaction model operations
   */
  async createTransaction(transactionData) {
    return await this.db.createTransaction(transactionData);
  }

  async getTransaction(hash) {
    return await this.db.getTransaction(hash);
  }

  async updateTransaction(hash, updates) {
    return await this.db.updateTransaction(hash, updates);
  }

  async getTransactionsByAddress(address, limit = 50) {
    return await this.db.getTransactionsByAddress(address, limit);
  }

  /**
   * Gas price tracking
   */
  async recordGasPrice(gasPriceData) {
    return await this.db.recordGasPrice(gasPriceData);
  }

  async getRecentGasPrices(limit = 100) {
    return await this.db.getRecentGasPrices(limit);
  }

  /**
   * Analytics and statistics
   */
  async getTransactionStats(address, days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      const result = await this.db.getTransactionsByAddress(address, 1000); // Get more for analysis
      
      if (!result.success) {
        throw new Error('Failed to get transactions');
      }
      
      const transactions = result.data.filter(tx => 
        new Date(tx.timestamp) >= startDate && tx.from_address === address
      );

      let totalValue = 0;
      let totalGasUsed = 0;
      let transactionCount = transactions.length;

      transactions.forEach(tx => {
        totalValue += parseFloat(tx.value || 0);
        totalGasUsed += parseInt(tx.gas_used || 0);
      });

      return {
        success: true,
        data: {
          address,
          period: `${days} days`,
          transactionCount,
          totalValue: totalValue.toString(),
          totalGasUsed: totalGasUsed.toString(),
          averageValue: transactionCount > 0 ? (totalValue / transactionCount).toString() : '0',
          averageGas: transactionCount > 0 ? Math.round(totalGasUsed / transactionCount).toString() : '0'
        }
      };
    } catch (error) {
      console.error('Error getting transaction stats:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * User-wallet relationship operations
   */
  async createUserWalletLink(linkData) {
    try {
      const { data, error } = await this.db
        .from('user_wallets')
        .insert({
          user_id: linkData.userId,
          wallet_address: linkData.walletAddress,
          linked_at: linkData.linkedAt,
          is_primary: linkData.isPrimary || false
        });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error creating user-wallet link:', error);
      return { success: false, error: error.message };
    }
  }

  async getUserWallets(userId) {
    try {
      const { data, error } = await this.db
        .from('user_wallets')
        .select(`
          *,
          wallets (
            address,
            network,
            created_at,
            last_accessed,
            transaction_count,
            total_volume
          )
        `)
        .eq('user_id', userId)
        .order('linked_at', { ascending: false });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error getting user wallets:', error);
      return { success: false, error: error.message };
    }
  }

  async unlinkUserWallet(userId, walletAddress) {
    try {
      const { data, error } = await this.db
        .from('user_wallets')
        .delete()
        .eq('user_id', userId)
        .eq('wallet_address', walletAddress);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error unlinking user wallet:', error);
      return { success: false, error: error.message };
    }
  }

  async setPrimaryWallet(userId, walletAddress) {
    try {
      // First, unset all primary flags for this user
      await this.db
        .from('user_wallets')
        .update({ is_primary: false })
        .eq('user_id', userId);

      // Then set the new primary wallet
      const { data, error } = await this.db
        .from('user_wallets')
        .update({ is_primary: true })
        .eq('user_id', userId)
        .eq('wallet_address', walletAddress);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error setting primary wallet:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = DatabaseModels;
