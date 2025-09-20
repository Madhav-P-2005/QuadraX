'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useWallet } from '@/lib/wallet-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  Filter,
  Calendar,
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
  ExternalLink
} from 'lucide-react'
import { motion } from 'framer-motion'

type TransactionType = 'all' | 'sent' | 'received'

export default function HistoryPage() {
  const [filter, setFilter] = useState<TransactionType>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const { wallet, user } = useWallet()

  const getFilteredTransactions = () => {
    if (!wallet?.transactions) return []

    let filtered = wallet.transactions

    // Filter by type
    if (filter === 'sent') {
      filtered = filtered.filter(tx => tx.type === 'sent')
    } else if (filter === 'received') {
      filtered = filtered.filter(tx => tx.type === 'received')
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(tx =>
        tx.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return filtered
  }

  const formatDate = (date: Date) => {
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

    if (diffInHours < 24) {
      return `${diffInHours}h ago`
    } else if (diffInHours < 24 * 7) {
      return `${Math.floor(diffInHours / 24)}d ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  const getTransactionIcon = (type: string) => {
    return type === 'sent' ? (
      <ArrowUpRight className="h-5 w-5 text-red-500" />
    ) : (
      <ArrowDownLeft className="h-5 w-5 text-green-500" />
    )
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

  const filteredTransactions = getFilteredTransactions()
  const sentCount = wallet?.transactions.filter(tx => tx.type === 'sent').length || 0
  const receivedCount = wallet?.transactions.filter(tx => tx.type === 'received').length || 0

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="mr-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Transaction History</h1>
              <p className="text-gray-600">
                {user?.preferences.elai5Mode
                  ? "See all your crypto money movements"
                  : "View all your cryptocurrency transactions"
                }
              </p>
            </div>
          </div>

          <Link href="/send">
            <Button>
              <ArrowUpRight className="h-4 w-4 mr-2" />
              Send Crypto
            </Button>
          </Link>
        </div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid md:grid-cols-3 gap-6 mb-8"
        >
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Transactions</p>
                  <p className="text-2xl font-bold">{wallet?.transactions.length || 0}</p>
                </div>
                <DollarSign className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Sent</p>
                  <p className="text-2xl font-bold text-red-600">{sentCount}</p>
                </div>
                <ArrowUpRight className="h-8 w-8 text-red-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Received</p>
                  <p className="text-2xl font-bold text-green-600">{receivedCount}</p>
                </div>
                <ArrowDownLeft className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Filters and Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4">
                {/* Filter Tabs */}
                <Tabs value={filter} onValueChange={(value) => setFilter(value as TransactionType)}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="all">All ({wallet?.transactions.length || 0})</TabsTrigger>
                    <TabsTrigger value="sent">Sent ({sentCount})</TabsTrigger>
                    <TabsTrigger value="received">Received ({receivedCount})</TabsTrigger>
                  </TabsList>
                </Tabs>

                {/* Search */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Transactions List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Transactions</CardTitle>
              <CardDescription>
                {filteredTransactions.length === 0
                  ? 'No transactions found'
                  : `Showing ${filteredTransactions.length} transaction${filteredTransactions.length === 1 ? '' : 's'}`
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredTransactions.length === 0 ? (
                <div className="text-center py-12">
                  <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
                  <p className="text-gray-600 mb-4">
                    {user?.preferences.elai5Mode
                      ? "You haven't sent or received any crypto yet. Start by receiving some test crypto!"
                      : "Your transaction history will appear here once you start using your wallet."
                    }
                  </p>
                  <Link href="/receive">
                    <Button>
                      <ArrowDownLeft className="h-4 w-4 mr-2" />
                      Receive Crypto
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredTransactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-6 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                          {getTransactionIcon(transaction.type)}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-medium text-gray-900">
                              {transaction.type === 'sent' ? 'Sent' : 'Received'}
                            </h4>
                            <Badge className={getStatusColor(transaction.status)}>
                              {getStatusIcon(transaction.status)}
                              <span className="ml-1 capitalize">{transaction.status}</span>
                            </Badge>
                          </div>

                          <p className="text-sm text-gray-600 mb-1">
                            {transaction.description}
                          </p>

                          <div className="flex items-center space-x-4 text-xs text-gray-500">
                            <span className="flex items-center">
                              <Calendar className="h-3 w-3 mr-1" />
                              {formatDate(transaction.timestamp)}
                            </span>
                            <span className="font-mono">
                              {transaction.address.slice(0, 6)}...{transaction.address.slice(-4)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className={`text-lg font-bold ${
                          transaction.type === 'sent' ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {transaction.type === 'sent' ? '-' : '+'}
                          {transaction.amount} ETH
                        </div>
                        <div className="text-sm text-gray-600">
                          ≈ ${transaction.amountUSD}
                        </div>
                        {transaction.gasFee && (
                          <div className="text-xs text-gray-500 mt-1">
                            Gas: {transaction.gasFee} ETH
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Educational Content */}
        {user?.preferences.elai5Mode && filteredTransactions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8"
          >
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-6">
                <h3 className="font-medium text-blue-900 mb-2">💡 Understanding Your Transactions</h3>
                <div className="text-sm text-blue-800 space-y-2">
                  <p><strong>Sent:</strong> When you send crypto, it leaves your wallet and goes to someone else.</p>
                  <p><strong>Received:</strong> When someone sends you crypto, it arrives in your wallet.</p>
                  <p><strong>Gas Fee:</strong> A small tip you pay to the network for processing your transaction.</p>
                  <p><strong>Confirmed:</strong> Your transaction is permanently recorded on the blockchain.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}
