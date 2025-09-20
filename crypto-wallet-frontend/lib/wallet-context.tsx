'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { apiService } from './api-service'
import { firebaseAuth } from './firebase-auth'

// Types for our wallet application
export interface Transaction {
  id: string
  type: 'sent' | 'received'
  amount: number
  amountUSD: number
  address: string
  timestamp: Date
  status: 'pending' | 'confirmed' | 'failed'
  description: string
  gasFee?: number
}

export interface WalletData {
  address: string
  balance: number
  balanceUSD: number
  transactions: Transaction[]
  network: 'mainnet' | 'sepolia'
  isDemoMode: boolean
}

export interface User {
  id: string
  name: string
  email: string
  avatar?: string
  preferences: {
    currency: 'USD' | 'EUR' | 'INR'
    theme: 'light' | 'dark'
    elai5Mode: boolean // Explain Like I'm 5 mode
    notifications: boolean
  }
  achievements: string[] // Gamified badges
}

interface WalletContextType {
  user: User | null
  wallet: WalletData | null
  isLoading: boolean

  // Authentication methods
  login: (email: string, password: string) => Promise<boolean>
  signup: (name: string, email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>

  // Wallet methods
  createWallet: () => Promise<void>
  sendTransaction: (to: string, amount: number) => Promise<boolean>
  refreshBalance: () => Promise<void>

  // User preferences
  updatePreferences: (preferences: Partial<User['preferences']>) => void
  toggleELI5Mode: () => void

  // Demo/Testnet mode
  toggleDemoMode: () => void
}

const WalletContext = createContext<WalletContextType | undefined>(undefined)

export function WalletProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Initialize with demo data (fallback)
  useEffect(() => {
    // Set up Firebase auth listener
    const unsubscribe = firebaseAuth.onAuthStateChange((firebaseUser) => {
      if (firebaseUser) {
        // Convert Firebase user to our User type
        const userData: User = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          email: firebaseUser.email || '',
          avatar: firebaseUser.photoURL || undefined,
          preferences: {
            currency: 'USD',
            theme: 'light',
            elai5Mode: true,
            notifications: true
          },
          achievements: ['account-created']
        }
        setUser(userData)

        // Load user's wallets
        loadUserWallets()
      } else {
        setUser(null)
        setWallet(null)
      }
    })

    return unsubscribe
  }, [])

  const loadUserWallets = async () => {
    try {
      const response = await apiService.getUserWallets()
      if (response.success && response.data && Array.isArray(response.data) && response.data.length > 0) {
        // Use the first wallet or primary wallet
        const primaryWallet = response.data.find((w: any) => w.is_primary) || response.data[0]

        // Load wallet balance and transactions
        await loadWalletData(primaryWallet.wallet_address)
      } else {
        // No wallets found, create demo wallet
        setDemoWallet()
      }
    } catch (error) {
      console.error('Failed to load user wallets:', error)
      setDemoWallet()
    }
  }

  const loadWalletData = async (address: string) => {
    try {
      setIsLoading(true)

      // Load balance
      const balanceResponse = await apiService.getBalance(address)
      const transactionsResponse = await apiService.getTransactionHistory(address, 20)

      if (balanceResponse.success && balanceResponse.data) {
        const balanceData = balanceResponse.data as any

        const walletData: WalletData = {
          address,
          balance: parseFloat(balanceData.balance?.eth || '0') || 0,
          balanceUSD: parseFloat(balanceData.balance?.usd || '0') || 0,
          network: 'sepolia', // Default to testnet
          isDemoMode: true,
          transactions: transactionsResponse.success && transactionsResponse.data && Array.isArray(transactionsResponse.data)
            ? transactionsResponse.data.map((tx: any) => ({
                id: tx.hash || tx.id,
                type: tx.from_address === address ? 'sent' : 'received',
                amount: parseFloat(tx.value) / Math.pow(10, 18), // Convert from wei
                amountUSD: 0, // Would need price API
                address: tx.from_address === address ? tx.to_address : tx.from_address,
                timestamp: new Date(tx.timestamp),
                status: tx.status || 'confirmed',
                description: tx.from_address === address ? 'Sent crypto' : 'Received crypto',
                gasFee: tx.gas_used ? parseFloat(tx.gas_used) / Math.pow(10, 18) : undefined
              }))
            : []
        }

        setWallet(walletData)
      } else {
        setDemoWallet()
      }
    } catch (error) {
      console.error('Failed to load wallet data:', error)
      setDemoWallet()
    } finally {
      setIsLoading(false)
    }
  }

  const setDemoWallet = () => {
    // Fallback to demo data
    const demoWallet: WalletData = {
      address: '0x742d35Cc6634C0532925a3b844A578a55169B77',
      balance: 2.45,
      balanceUSD: 4890.50,
      network: 'sepolia',
      isDemoMode: true,
      transactions: [
        {
          id: 'tx-demo-1',
          type: 'received',
          amount: 1.5,
          amountUSD: 3000.00,
          address: '0x8ba1f109551bD432803012645Ac136c0532925a3b',
          timestamp: new Date(Date.now() - 86400000),
          status: 'confirmed',
          description: 'Demo: Received from friend'
        },
        {
          id: 'tx-demo-2',
          type: 'sent',
          amount: 0.5,
          amountUSD: 1000.00,
          address: '0x742d35Cc6634C0532925a3b844A578a55169B78',
          timestamp: new Date(Date.now() - 172800000),
          status: 'confirmed',
          description: 'Demo: Sent to coffee shop',
          gasFee: 0.002
        }
      ]
    }
    setWallet(demoWallet)
  }

  // Authentication methods
  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true)
    try {
      const result = await firebaseAuth.signIn(email, password)
      setIsLoading(false)
      return result.success
    } catch (error) {
      setIsLoading(false)
      console.error('Login failed:', error)
      return false
    }
  }

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    setIsLoading(true)
    try {
      const result = await firebaseAuth.signUp(email, password, name)
      setIsLoading(false)
      return result.success
    } catch (error) {
      setIsLoading(false)
      console.error('Signup failed:', error)
      return false
    }
  }

  const logout = async (): Promise<void> => {
    try {
      await firebaseAuth.signOut()
      setUser(null)
      setWallet(null)
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  // Wallet methods
  const createWallet = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const response = await apiService.createWallet()
      if (response.success && response.data && typeof response.data === 'object' && 'address' in response.data) {
        // Link the new wallet to user
        await apiService.linkWallet((response.data as any).address)

        // Load the new wallet data
        await loadWalletData((response.data as any).address)
      } else {
        throw new Error(response.message || 'Failed to create wallet')
      }
    } catch (error) {
      console.error('Failed to create wallet:', error)
      setDemoWallet()
    } finally {
      setIsLoading(false)
    }
  }

  const sendTransaction = async (to: string, amount: number): Promise<boolean> => {
    if (!wallet) return false

    setIsLoading(true)
    try {
      // In a real implementation, you'd need the private key
      // For demo purposes, we'll simulate the transaction
      const mockPrivateKey = '0x' + Math.random().toString(16).substring(2, 66)

      const response = await apiService.sendTransaction(mockPrivateKey, to, amount.toString())

      if (response.success) {
        // Update local wallet state
        setWallet(prev => prev ? {
          ...prev,
          balance: prev.balance - amount,
          balanceUSD: (prev.balance - amount) * 2000,
          transactions: [{
            id: response.data && typeof response.data === 'object' && 'hash' in response.data ? (response.data as any).hash : `tx-${Date.now()}`,
            type: 'sent',
            amount,
            amountUSD: amount * 2000,
            address: to,
            timestamp: new Date(),
            status: 'confirmed',
            description: 'Sent crypto',
            gasFee: 0.001
          }, ...prev.transactions]
        } : null)

        return true
      } else {
        throw new Error(response.message || 'Transaction failed')
      }
    } catch (error) {
      console.error('Transaction failed:', error)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const refreshBalance = async (): Promise<void> => {
    if (!wallet) return

    setIsLoading(true)
    try {
      const response = await apiService.getBalance(wallet.address)
      if (response.success && response.data && typeof response.data === 'object' && 'balance' in response.data) {
        const balanceData = (response.data as any).balance
        setWallet(prev => prev ? {
          ...prev,
          balance: parseFloat(balanceData?.eth || '0') || prev.balance,
          balanceUSD: parseFloat(balanceData?.usd || '0') || prev.balanceUSD,
        } : null)
      }
    } catch (error) {
      console.error('Failed to refresh balance:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // User preferences
  const updatePreferences = (preferences: Partial<User['preferences']>) => {
    if (user) {
      setUser(prev => prev ? {
        ...prev,
        preferences: { ...prev.preferences, ...preferences }
      } : null)
    }
  }

  const toggleELI5Mode = () => {
    if (user) {
      setUser(prev => prev ? {
        ...prev,
        preferences: {
          ...prev.preferences,
          elai5Mode: !prev.preferences.elai5Mode
        }
      } : null)
    }
  }

  // Demo/Testnet mode
  const toggleDemoMode = () => {
    if (wallet) {
      setWallet(prev => prev ? {
        ...prev,
        isDemoMode: !prev.isDemoMode,
        network: prev.isDemoMode ? 'mainnet' : 'sepolia'
      } : null)
    }
  }

  const value: WalletContextType = {
    user,
    wallet,
    isLoading,
    login,
    signup,
    logout,
    createWallet,
    sendTransaction,
    refreshBalance,
    updatePreferences,
    toggleELI5Mode,
    toggleDemoMode
  }

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet() {
  const context = useContext(WalletContext)
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider')
  }
  return context
}
