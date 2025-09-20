'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useWallet } from '@/lib/wallet-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  ArrowLeft,
  Send,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Info,
  Zap,
  Shield
} from 'lucide-react'
import { motion } from 'framer-motion'

interface SendStep {
  id: string
  title: string
  description: string
  completed: boolean
}

export default function SendPage() {
  const [currentStep, setCurrentStep] = useState(0)
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [amountUSD, setAmountUSD] = useState('')
  const [gasFee, setGasFee] = useState('0.002')
  const [isReviewing, setIsReviewing] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const { wallet, sendTransaction, user } = useWallet()
  const router = useRouter()

  const steps: SendStep[] = [
    {
      id: 'recipient',
      title: 'Recipient Address',
      description: 'Enter the wallet address you want to send to',
      completed: recipient.length > 0
    },
    {
      id: 'amount',
      title: 'Amount',
      description: 'Choose how much crypto to send',
      completed: amount.length > 0
    },
    {
      id: 'review',
      title: 'Review & Confirm',
      description: 'Double-check everything before sending',
      completed: false
    }
  ]

  // Mock gas estimation
  const estimateGasFee = (ethAmount: string) => {
    const baseFee = 0.002
    const percentageFee = parseFloat(ethAmount) * 0.001
    return Math.max(baseFee, percentageFee).toFixed(6)
  }

  const handleAmountChange = (value: string) => {
    setAmount(value)
    if (value && !isNaN(parseFloat(value))) {
      const usdValue = (parseFloat(value) * 2000).toFixed(2)
      setAmountUSD(usdValue)
      setGasFee(estimateGasFee(value))
    } else {
      setAmountUSD('')
      setGasFee('0.002')
    }
  }

  const validateRecipient = (address: string) => {
    // Simple validation - in real app, this would be more thorough
    return address.startsWith('0x') && address.length === 42
  }

  const validateAmount = (ethAmount: string) => {
    const numAmount = parseFloat(ethAmount)
    const numGasFee = parseFloat(gasFee)
    const totalCost = numAmount + numGasFee

    if (isNaN(numAmount) || numAmount <= 0) {
      return 'Please enter a valid amount'
    }

    if (totalCost > wallet.balance) {
      return 'Insufficient balance including gas fee'
    }

    return null
  }

  const canProceedToReview = () => {
    return recipient && amount && validateRecipient(recipient) && !validateAmount(amount)
  }

  const handleReview = () => {
    const amountError = validateAmount(amount)
    if (amountError) {
      setError(amountError)
      return
    }

    if (!validateRecipient(recipient)) {
      setError('Please enter a valid Ethereum address')
      return
    }

    setError('')
    setIsReviewing(true)
  }

  const handleSend = async () => {
    setIsSending(true)
    setError('')

    try {
      // Mock transaction - in real app, this would call your backend
      const success = await sendTransaction(recipient, parseFloat(amount))

      if (success) {
        setSuccess(true)
        setTimeout(() => {
          router.push('/dashboard')
        }, 3000)
      } else {
        setError('Transaction failed. Please try again.')
      }
    } catch (error) {
      setError('Transaction failed. Please check your connection and try again.')
    } finally {
      setIsSending(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full"
        >
          <Card className="text-center">
            <CardContent className="p-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Transaction Sent!</h2>
              <p className="text-gray-600 mb-6">
                Your {amount} ETH has been sent successfully.
              </p>

              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">To:</span>
                  <span className="font-mono text-xs">
                    {recipient.slice(0, 6)}...{recipient.slice(-4)}
                  </span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Amount:</span>
                  <span>{amount} ETH</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Gas Fee:</span>
                  <span>{gasFee} ETH</span>
                </div>
              </div>

              <Button onClick={() => router.push('/dashboard')} className="w-full">
                Back to Dashboard
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  if (isReviewing) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-6 py-8 max-w-2xl">
          {/* Header */}
          <div className="flex items-center mb-8">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="mr-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Review Transaction</h1>
              <p className="text-gray-600">Please double-check everything before sending</p>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Transaction Details</CardTitle>
                <CardDescription>
                  Review all details carefully before confirming
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Recipient */}
                <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Recipient</p>
                    <p className="text-sm text-gray-600 font-mono">
                      {recipient.slice(0, 10)}...{recipient.slice(-8)}
                    </p>
                  </div>
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>

                {/* Amount */}
                <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Amount</p>
                    <p className="text-lg font-bold">{amount} ETH</p>
                    <p className="text-sm text-gray-600">≈ ${amountUSD} USD</p>
                  </div>
                  <DollarSign className="h-5 w-5 text-green-500" />
                </div>

                {/* Gas Fee */}
                <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Network Fee</p>
                    <p className="text-sm text-gray-600">
                      {user?.preferences.elai5Mode ? 'Tip for miners' : 'Gas Fee'}
                    </p>
                    <p className="text-sm">{gasFee} ETH</p>
                  </div>
                  <Zap className="h-5 w-5 text-blue-500" />
                </div>

                {/* Total */}
                <div className="flex justify-between items-center p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
                  <div>
                    <p className="font-bold text-gray-900">Total Cost</p>
                    <p className="text-sm text-gray-600">Amount + Network Fee</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg">
                      {(parseFloat(amount) + parseFloat(gasFee)).toFixed(6)} ETH
                    </p>
                    <p className="text-sm text-gray-600">
                      ≈ ${(parseFloat(amountUSD) + parseFloat(gasFee) * 2000).toFixed(2)} USD
                    </p>
                  </div>
                </div>

                {/* Security Notice */}
                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Security Check:</strong> Double-check the recipient address.
                    Once sent, this transaction cannot be reversed.
                  </AlertDescription>
                </Alert>

                {/* Error Message */}
                {error && (
                  <Alert className="border-red-200 bg-red-50">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-800">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Action Buttons */}
                <div className="flex space-x-4">
                  <Button
                    variant="outline"
                    onClick={() => setIsReviewing(false)}
                    className="flex-1"
                  >
                    Edit Transaction
                  </Button>
                  <Button
                    onClick={handleSend}
                    disabled={isSending}
                    className="flex-1"
                  >
                    {isSending ? 'Sending...' : 'Send Transaction'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8 max-w-2xl">
        {/* Header */}
        <div className="flex items-center mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="mr-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Send Crypto</h1>
            <p className="text-gray-600">
              {user?.preferences.elai5Mode
                ? "Send your digital money to someone else's wallet"
                : "Transfer cryptocurrency to another wallet address"
              }
            </p>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex justify-between mb-4">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  index <= currentStep && step.completed
                    ? 'bg-indigo-600 text-white'
                    : index === currentStep
                    ? 'bg-indigo-100 text-indigo-600 border-2 border-indigo-600'
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {index + 1}
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-16 h-1 mx-2 ${
                    index < currentStep ? 'bg-indigo-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="text-center">
            <h3 className="font-medium text-gray-900">{steps[currentStep].title}</h3>
            <p className="text-sm text-gray-600">{steps[currentStep].description}</p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardContent className="p-8">
              {/* Step 1: Recipient */}
              {currentStep === 0 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="recipient">Recipient Address</Label>
                    <Input
                      id="recipient"
                      placeholder="0x..."
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      className="h-12 text-sm font-mono"
                    />
                    {recipient && (
                      <div className="flex items-center space-x-2">
                        {validateRecipient(recipient) ? (
                          <>
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span className="text-sm text-green-600">Valid address</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="h-4 w-4 text-red-500" />
                            <span className="text-sm text-red-600">Invalid address format</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      {user?.preferences.elai5Mode
                        ? "Make sure you have the correct wallet address. You can ask the recipient to copy it from their wallet."
                        : "Enter the recipient's Ethereum address (0x...). You can paste it from your clipboard."
                      }
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* Step 2: Amount */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount to Send</Label>
                    <div className="relative">
                      <Input
                        id="amount"
                        type="number"
                        step="0.000001"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => handleAmountChange(e.target.value)}
                        className="h-12 text-lg pr-16"
                      />
                      <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500">
                        ETH
                      </span>
                    </div>
                    {amountUSD && (
                      <p className="text-sm text-gray-600">
                        ≈ ${amountUSD} USD
                      </p>
                    )}
                  </div>

                  {/* Balance Info */}
                  <Card className="bg-gray-50">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Available Balance:</span>
                        <span className="font-medium">{wallet.balance} ETH</span>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-sm text-gray-600">Network Fee:</span>
                        <span className="font-medium">≈ {gasFee} ETH</span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Amount Validation */}
                  {amount && validateAmount(amount) && (
                    <Alert className="border-red-200 bg-red-50">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <AlertDescription className="text-red-800">
                        {validateAmount(amount)}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {/* Error Message */}
              {error && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-800">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-8">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                  disabled={currentStep === 0}
                >
                  Back
                </Button>

                {currentStep === 0 && (
                  <Button
                    onClick={() => setCurrentStep(1)}
                    disabled={!recipient || !validateRecipient(recipient)}
                  >
                    Next: Choose Amount
                  </Button>
                )}

                {currentStep === 1 && (
                  <Button
                    onClick={handleReview}
                    disabled={!canProceedToReview()}
                  >
                    Review Transaction
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
