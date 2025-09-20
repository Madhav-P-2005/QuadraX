// API Service Layer for Backend Integration
// Handles all communication with the crypto-wallet-backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

class ApiService {
  private baseURL: string

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseURL}${endpoint}`
      const config: RequestInit = {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      }

      // Add Firebase auth token if available
      if (typeof window !== 'undefined') {
        try {
          // Import Firebase auth service dynamically to avoid circular imports
          const { firebaseAuth } = await import('./firebase-auth')
          const token = await firebaseAuth.getIdToken()

          if (token) {
            config.headers = {
              ...config.headers,
              Authorization: `Bearer ${token}`,
            }
          }
        } catch (error) {
          console.warn('Failed to get Firebase token:', error)
          // Fallback to localStorage if dynamic import fails
          const token = localStorage.getItem('firebase_token')
          if (token) {
            config.headers = {
              ...config.headers,
              Authorization: `Bearer ${token}`,
            }
          }
        }
      }

      const response = await fetch(url, config)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('API request failed:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  // Authentication Methods
  async verifyToken(idToken: string) {
    return this.request('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    })
  }

  async getUserProfile() {
    return this.request('/auth/me')
  }

  async updateUserProfile(updates: any) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  }

  async linkWallet(walletAddress: string) {
    return this.request('/auth/wallet/link', {
      method: 'POST',
      body: JSON.stringify({ walletAddress }),
    })
  }

  async getUserWallets() {
    return this.request('/auth/wallet')
  }

  // Wallet Methods
  async createWallet() {
    return this.request('/api/wallet/create', {
      method: 'POST',
    })
  }

  async validateAddress(address: string) {
    return this.request('/api/wallet/validate', {
      method: 'POST',
      body: JSON.stringify({ address }),
    })
  }

  async getBalance(address: string) {
    return this.request(`/api/wallet/${address}/balance`)
  }

  async importWallet(mnemonic: string) {
    return this.request('/api/wallet/import', {
      method: 'POST',
      body: JSON.stringify({ mnemonic }),
    })
  }

  // Transaction Methods
  async sendTransaction(privateKey: string, to: string, amount: string, gasSettings?: any) {
    return this.request('/api/transaction/send', {
      method: 'POST',
      body: JSON.stringify({ privateKey, to, amount, gasSettings }),
    })
  }

  async getTransactionDetails(hash: string) {
    return this.request(`/api/transaction/${hash}`)
  }

  async waitForTransaction(hash: string, confirmations: number = 1) {
    return this.request(`/api/transaction/${hash}/wait`, {
      method: 'POST',
      body: JSON.stringify({ confirmations }),
    })
  }

  async getTransactionHistory(address: string, limit: number = 50) {
    return this.request(`/api/transaction/history/${address}?limit=${limit}`)
  }

  // Gas/Network Methods
  async getCurrentGasFees() {
    return this.request('/api/gas/current')
  }

  async estimateGas(from: string, to: string, value: string, data?: string) {
    return this.request('/api/gas/estimate', {
      method: 'POST',
      body: JSON.stringify({ from, to, value, data }),
    })
  }

  async getGasHistory(blocks: number = 10) {
    return this.request(`/api/gas/history?blocks=${blocks}`)
  }

  async getNetworkInfo() {
    return this.request('/api/network')
  }

  // Blockchain Methods
  async getRecentBlocks(count: number = 10) {
    return this.request(`/api/blockchain/blocks?count=${count}`)
  }

  async getNetworkStats() {
    return this.request('/api/blockchain/stats')
  }

  async searchTransactions(address: string, fromBlock?: number, toBlock?: number) {
    return this.request('/api/blockchain/search-transactions', {
      method: 'POST',
      body: JSON.stringify({ address, fromBlock, toBlock }),
    })
  }

  async batchQueryAddresses(addresses: string[]) {
    return this.request('/api/blockchain/batch-query', {
      method: 'POST',
      body: JSON.stringify({ addresses }),
    })
  }
}

// Export singleton instance
export const apiService = new ApiService()
export default apiService
