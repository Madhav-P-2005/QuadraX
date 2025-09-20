'use client'

import { useWallet } from '@/lib/wallet-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import {
  Send,
  ArrowDown,
  Settings,
  Bell,
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Network,
  DollarSign,
  ArrowRight,
  Shield,
  Eye
} from 'lucide-react'
import Link from 'next/link'
import { motion } from 'framer-motion'

export default function Dashboard() {
  const { user, wallet, toggleELI5Mode, toggleDemoMode } = useWallet()

  if (!user || !wallet) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Loading...</h1>
          <p>Please wait while we load your dashboard.</p>
        </div>
      </div>
    )
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: user.preferences.currency,
    }).format(amount)
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Clock className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'failed':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center space-x-2">
                <Wallet className="h-8 w-8 text-indigo-600" />
                <span className="text-2xl font-bold text-gray-900">CryptoWallet</span>
              </Link>
              <div className="flex items-center space-x-2">
                <Network className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">
                  {wallet.network === 'sepolia' ? 'Testnet' : 'Mainnet'}
                </span>
                <Badge variant={wallet.network === 'sepolia' ? 'secondary' : 'default'}>
                  {wallet.network === 'sepolia' ? 'Demo' : 'Live'}
                </Badge>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleDemoMode}
                className="flex items-center space-x-2"
              >
                <Eye className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {wallet.isDemoMode ? 'Demo Mode' : 'Live Mode'}
                </span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={toggleELI5Mode}
                className="flex items-center space-x-2"
              >
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {user.preferences.elai5Mode ? 'ELI5 On' : 'ELI5 Off'}
                </span>
              </Button>

              <Button variant="ghost" size="sm">
                <Bell className="h-4 w-4" />
              </Button>

              <Link href="/settings">
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>

              <Avatar className="h-8 w-8">
                <AvatarFallback>{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user.name}! 👋
          </h1>
          <p className="text-gray-600">
            {user.preferences.elai5Mode
              ? "Here's what's happening with your crypto wallet today:"
              : "Manage your cryptocurrency portfolio with confidence"}
          </p>
        </motion.div>

        {/* Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <Card className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
            <CardContent className="p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-indigo-100 mb-1">Total Balance</p>
                  <h2 className="text-4xl font-bold">{formatCurrency(wallet.balanceUSD)}</h2>
                  <p className="text-indigo-100 mt-1">
                    {wallet.balance} ETH
                  </p>
                </div>
                <div className="flex space-x-4">
                  <Link href="/send">
                    <Button size="lg" className="bg-white text-indigo-600 hover:bg-gray-100">
                      <Send className="h-5 w-5 mr-2" />
                      Send
                    </Button>
                  </Link>
                  <Link href="/receive">
                    <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-indigo-600">
                      <ArrowDown className="h-5 w-5 mr-2" />
                      Receive
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Address Display */}
              <div className="bg-white/10 rounded-lg p-4">
                <p className="text-sm text-indigo-100 mb-2">Your Wallet Address</p>
                <div className="flex items-center justify-between">
                  <code className="text-sm bg-white/20 px-3 py-1 rounded">
                    {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                  </code>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-white hover:bg-white/20"
                    onClick={() => navigator.clipboard.writeText(wallet.address)}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Recent Transactions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Recent Transactions
                  <Link href="/history">
                    <Button variant="ghost" size="sm">
                      View All
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {wallet.transactions.slice(0, 5).map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-full">
                          {transaction.type === 'sent' ? (
                            <Send className="h-5 w-5 text-red-500" />
                          ) : (
                            <ArrowDown className="h-5 w-5 text-green-500" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {transaction.type === 'sent' ? 'Sent' : 'Received'} {transaction.amount} ETH
                          </p>
                          <p className="text-sm text-gray-600">
                            {transaction.description} • {formatDate(transaction.timestamp)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {transaction.address.slice(0, 6)}...{transaction.address.slice(-4)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={getStatusColor(transaction.status)}>
                          {getStatusIcon(transaction.status)}
                          <span className="ml-1 capitalize">{transaction.status}</span>
                        </Badge>
                        <p className="text-sm text-gray-600 mt-1">
                          {formatCurrency(transaction.amountUSD)}
                        </p>
                      </div>
                    </div>
                  ))}

                  {wallet.transactions.length === 0 && (
                    <div className="text-center py-8">
                      <Wallet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No transactions yet</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Your transaction history will appear here
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Actions & Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/send">
                  <Button className="w-full justify-start" variant="outline">
                    <Send className="h-4 w-4 mr-3" />
                    Send Crypto
                  </Button>
                </Link>
                <Link href="/receive">
                  <Button className="w-full justify-start" variant="outline">
                    <ArrowDown className="h-4 w-4 mr-3" />
                    Receive Crypto
                  </Button>
                </Link>
                <Button className="w-full justify-start" variant="outline">
                  <TrendingUp className="h-4 w-4 mr-3" />
                  View Analytics
                </Button>
              </CardContent>
            </Card>

            {/* Achievements */}
            <Card>
              <CardHeader>
                <CardTitle>Your Achievements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {user.achievements.map((achievement, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                        🏆
                      </div>
                      <div>
                        <p className="font-medium text-sm capitalize">
                          {achievement.replace('-', ' ')}
                        </p>
                        <p className="text-xs text-gray-600">Achievement unlocked!</p>
                      </div>
                    </div>
                  ))}

                  {user.achievements.length === 0 && (
                    <p className="text-sm text-gray-600 text-center py-4">
                      Complete actions to earn achievements!
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Security Tips */}
            {user.preferences.elai5Mode && (
              <Card className="border-yellow-200 bg-yellow-50">
                <CardHeader>
                  <CardTitle className="text-yellow-800 flex items-center">
                    <Shield className="h-5 w-5 mr-2" />
                    Security Tip
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-yellow-700">
                    Never share your private keys or seed phrase with anyone.
                    Crypto wallets are like bank accounts - keep them secure!
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
