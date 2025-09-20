'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useWallet } from '@/lib/wallet-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft,
  Copy,
  Check,
  QrCode,
  Shield,
  AlertTriangle,
  Info,
  Share,
  ExternalLink
} from 'lucide-react'
import { motion } from 'framer-motion'

// Simple QR code placeholder - in real app, use a QR library
const QRCodePlaceholder = ({ value, size = 200 }: { value: string; size?: number }) => (
  <div
    className="bg-white border-2 border-gray-200 rounded-lg flex items-center justify-center"
    style={{ width: size, height: size }}
  >
    <div className="text-center">
      <QrCode className="h-12 w-12 text-gray-400 mx-auto mb-2" />
      <p className="text-xs text-gray-500">QR Code</p>
      <p className="text-xs text-gray-400 mt-1 font-mono">
        {value.slice(0, 10)}...
      </p>
    </div>
  </div>
)

export default function ReceivePage() {
  const [copied, setCopied] = useState(false)
  const { wallet, user } = useWallet()

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const generateQRData = (address: string) => {
    // Simple Ethereum address QR code data
    return `ethereum:${address}`
  }

  if (!wallet) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Loading...</h1>
          <p>Please wait while we load your wallet.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="mr-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Receive Crypto</h1>
            <p className="text-gray-600">
              {user?.preferences.elai5Mode
                ? "Share your wallet address to receive digital money"
                : "Share your wallet address to receive cryptocurrency"
              }
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* QR Code and Address */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Your Wallet Address</CardTitle>
                <CardDescription>
                  {user?.preferences.elai5Mode
                    ? "This is your unique address where people can send you crypto"
                    : "Share this address with others to receive cryptocurrency"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* QR Code */}
                <div className="flex justify-center">
                  <QRCodePlaceholder
                    value={generateQRData(wallet.address)}
                    size={200}
                  />
                </div>

                {/* Address */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Wallet Address
                  </label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 bg-gray-100 p-3 rounded-lg font-mono text-sm break-all">
                      {wallet.address}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(wallet.address)}
                      className="shrink-0"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  {copied && (
                    <p className="text-sm text-green-600 flex items-center">
                      <Check className="h-4 w-4 mr-1" />
                      Address copied to clipboard!
                    </p>
                  )}
                </div>

                {/* Network Info */}
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${
                      wallet.network === 'sepolia' ? 'bg-yellow-500' : 'bg-green-500'
                    }`} />
                    <span className="text-sm font-medium">
                      {wallet.network === 'sepolia' ? 'Testnet' : 'Mainnet'}
                    </span>
                  </div>
                  <Badge variant={wallet.network === 'sepolia' ? 'secondary' : 'default'}>
                    {wallet.network === 'sepolia' ? 'Demo' : 'Live'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Safety and Instructions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Safety Alert */}
            <Alert className="border-red-200 bg-red-50">
              <Shield className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <strong>Security First:</strong> Only share your address with people you trust.
                Never share your private keys or seed phrase.
              </AlertDescription>
            </Alert>

            {/* Instructions */}
            <Card>
              <CardHeader>
                <CardTitle>How to Receive Crypto</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-indigo-600">1</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Share Your Address</p>
                    <p className="text-sm text-gray-600">
                      {user?.preferences.elai5Mode
                        ? "Copy your address and give it to the person sending you crypto"
                        : "Copy your wallet address and share it with the sender"
                      }
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-indigo-600">2</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Use QR Code</p>
                    <p className="text-sm text-gray-600">
                      Show the QR code to someone with a crypto wallet app
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-indigo-600">3</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Wait for Confirmation</p>
                    <p className="text-sm text-gray-600">
                      {user?.preferences.elai5Mode
                        ? "The crypto will arrive in your wallet after the network confirms it"
                        : "Transaction will be confirmed after network validation"
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Supported Networks */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Supported Networks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="font-medium">Ethereum</span>
                    </div>
                    <Badge variant="secondary">ETH</Badge>
                  </div>

                  {wallet.network === 'sepolia' && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-start space-x-2">
                        <Info className="h-4 w-4 text-yellow-600 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-yellow-900">Testnet Mode</p>
                          <p className="text-xs text-yellow-700">
                            You're currently on testnet. Use test ETH for practice.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-4">
              <Link href="/dashboard">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Dashboard
                </Button>
              </Link>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: 'My Crypto Wallet Address',
                      text: `Send crypto to: ${wallet.address}`,
                      url: window.location.href
                    })
                  }
                }}
              >
                <Share className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </motion.div>
        </div>

        {/* Bottom Safety Notice */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8"
        >
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> Never send crypto to addresses you don't trust.
              Double-check addresses before sending. Crypto transactions are irreversible.
              {user?.preferences.elai5Mode && (
                <span className="block mt-2">
                  Think of crypto addresses like bank account numbers - only give yours to people you trust!
                </span>
              )}
            </AlertDescription>
          </Alert>
        </motion.div>
      </div>
    </div>
  )
}
