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
  // Local testnet key management (frontend-only for hackathon/testing)
  saveLocalPrivateKey: (pk: string) => void
}

const WalletContext = createContext<WalletContextType | undefined>(undefined)

export function WalletProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Local testnet private key helpers (frontend only for hackathon/testing)
  const LOCAL_PK_KEY = 'sproutwallet_testnet_pk'
  const setLocalPrivateKey = (pk: string) => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(LOCAL_PK_KEY, pk)
    } catch (e) {
      console.warn('Failed to store private key locally')
    }
  }
  const getLocalPrivateKey = (): string | null => {
    if (typeof window === 'undefined') return null
    try {
      return localStorage.getItem(LOCAL_PK_KEY)
    } catch (e) {
      return null
    }
  }

  // Initialize with demo data (fallback)
  useEffect(() => {
    // Set up Firebase auth listener
    const unsubscribe = firebaseAuth.onAuthStateChange((firebaseUser) => {
      if (firebaseUser) {
        if (firebaseUser.uid === 'demo-user-123') {
          // Demo mode: set demo user and demo wallet so UI can render
          const demoUser: User = {
            id: 'demo-user-123',
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Demo User',
            email: firebaseUser.email || 'demo@cryptowallet.com',
            avatar: firebaseUser.photoURL || undefined,
            preferences: {
              currency: 'USD',
              theme: 'light',
              elai5Mode: true,
              notifications: true
            },
            achievements: ['account-created']
          }
          setUser(demoUser)
          setDemoWallet()
        } else {
          // Real user: set user and load wallets from backend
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
          loadUserWallets()
        }
      } else {
        setUser(null)
        setWallet(null)
      }
    })

    return unsubscribe
  }, [])

  const loadUserWallets = async () => {
    try {
      // Skip API calls in demo mode
      if (process.env.NEXT_PUBLIC_FIREBASE_API_KEY === 'demo-api-key') {
        console.log('Demo mode: Skipping wallet API calls')
        setWallet(null)
        return
      }

      // Load real user wallets from backend
      const response = await apiService.getUserWallets()
      if (response.success && response.data && Array.isArray(response.data) && response.data.length > 0) {
        // Use the first wallet or primary wallet
        const primaryWallet = response.data.find((w: any) => w.is_primary) || response.data[0]

        // Load wallet balance and transactions
        await loadWalletData(primaryWallet.wallet_address)
      } else {
        // No wallets found - auto-provision a new wallet and link it
        console.log('No wallets found for user - creating and linking a new wallet')
        const created = await apiService.createWallet()
        if (created.success && created.data && typeof created.data === 'object' && 'address' in created.data) {
          const addr = (created.data as any).address
          const linked = await apiService.linkWallet(addr)
          if (linked.success) {
            await loadWalletData(addr)
          } else {
            console.warn('Failed to link newly created wallet')
            setWallet(null)
          }
        } else {
          console.warn('Failed to auto-create wallet for user')
          setWallet(null)
        }
      }
    } catch (error) {
      console.error('Failed to load user wallets:', error)
      // Don't fall back to demo data - let user know they need to set up a wallet
      setWallet(null)
    }
  }

  const loadWalletData = async (address: string) => {
    try {
      setIsLoading(true)

      // Load real balance from backend
      const balanceResponse = await apiService.getBalance(address)
      const transactionsResponse = await apiService.getTransactionHistory(address, 20)

      if (balanceResponse.success && balanceResponse.data) {
        const balanceData = balanceResponse.data as any

        const walletData: WalletData = {
          address,
          balance: parseFloat(balanceData.balance?.eth || '0') || 0,
          balanceUSD: parseFloat(balanceData.balance?.usd || '0') || 0,
          network: 'sepolia', // Default to testnet
          isDemoMode: false, // Real data, not demo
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
        // No balance data available
        console.log('No balance data available for wallet:', address)
        setWallet(null)
      }
    } catch (error) {
      console.error('Failed to load wallet data:', error)
      setWallet(null)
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
      // Don't fall back to demo wallet
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const sendTransaction = async (to: string, amount: number): Promise<boolean> => {
    if (!wallet) return false

    setIsLoading(true)
    try {
      // Hackathon/Testnet approach: use a locally stored testnet private key for signing on backend
      const pk = getLocalPrivateKey()
      if (!pk) {
        throw new Error('Missing testnet private key. Please add your Sepolia private key in Settings to enable sending.')
      }

      const response = await apiService.sendTransaction(pk, to, amount.toString())

      if (response.success) {
        // Update local wallet state
        setWallet(prev => prev ? {
          ...prev,
          balance: prev.balance - amount,
          balanceUSD: (prev.balance - amount) * 2000, // Rough USD conversion
          transactions: [{
            id: response.data && typeof response.data === 'object' && 'hash' in response.data ? (response.data as any).hash : `tx-${Date.now()}`,
            type: 'sent',
            amount,
            amountUSD: amount * 2000,
            address: to,
            timestamp: new Date(),
            status: 'pending', // Start as pending, backend will update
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
    toggleDemoMode,
    saveLocalPrivateKey: (pk: string) => setLocalPrivateKey(pk)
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
