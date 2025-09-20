'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useWallet } from '@/lib/wallet-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  ArrowLeft,
  Settings,
  User,
  Bell,
  Moon,
  Sun,
  Shield,
  Trophy,
  Book,
  HelpCircle,
  Download,
  Upload,
  Eye,
  EyeOff
} from 'lucide-react'
import { motion } from 'framer-motion'

export default function SettingsPage() {
  const { user, updatePreferences, toggleELI5Mode, toggleDemoMode, wallet, saveLocalPrivateKey } = useWallet()
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [localPk, setLocalPk] = useState('')
  const [pkSaved, setPkSaved] = useState<string>('')

  if (!user || !wallet) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Loading...</h1>
          <p>Please wait while we load your settings.</p>
        </div>
      </div>
    )
  }

  const handlePreferenceChange = (key: keyof typeof user.preferences, value: any) => {
    updatePreferences({ [key]: value })
  }

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode)
    // In a real app, this would update the theme context
  }

  const achievements = [
    { id: 'wallet-created', name: 'First Steps', description: 'Created your crypto wallet', icon: '🎉', unlocked: true },
    { id: 'first-transaction', name: 'Money Mover', description: 'Sent your first transaction', icon: '💸', unlocked: true },
    { id: 'security-master', name: 'Security Expert', description: 'Completed all security tutorials', icon: '🔒', unlocked: false },
    { id: 'learning-champion', name: 'Learning Champion', description: 'Read all educational content', icon: '📚', unlocked: false },
    { id: 'network-explorer', name: 'Network Explorer', description: 'Used both testnet and mainnet', icon: '🌐', unlocked: false },
  ]

  const learningTopics = [
    { title: 'What is a Crypto Wallet?', completed: true },
    { title: 'Understanding Gas Fees', completed: true },
    { title: 'How to Spot Scams', completed: false },
    { title: 'Private Keys vs Public Keys', completed: false },
    { title: 'Blockchain Basics', completed: false },
  ]

  const completedAchievements = achievements.filter(a => a.unlocked).length
  const totalAchievements = achievements.length
  const achievementProgress = (completedAchievements / totalAchievements) * 100

  const handleSavePk = () => {
    const trimmed = localPk.trim()
    if (!trimmed) return
    // Basic validation for hex private key (0x-prefixed, 66 chars typical)
    const isHex = /^0x[0-9a-fA-F]{64}$/.test(trimmed)
    if (!isHex) {
      setPkSaved('Invalid private key format. Expected 0x + 64 hex chars.')
      return
    }
    saveLocalPrivateKey(trimmed)
    setPkSaved('Saved! This key is stored locally in your browser for testnet only.')
    setLocalPk('')
    setTimeout(() => setPkSaved(''), 4000)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="mr-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Settings & Learning</h1>
            <p className="text-gray-600">
              {user.preferences.elai5Mode
                ? "Customize your wallet and learn about crypto"
                : "Manage your preferences and continue learning"
              }
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Settings */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Settings */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Profile Settings
                  </CardTitle>
                  <CardDescription>
                    Manage your account information and preferences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center">
                      <span className="text-2xl">{user.avatar || '👤'}</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-medium">{user.name}</h3>
                      <p className="text-gray-600">{user.email}</p>
                    </div>
                  </div>

                  {/* Preferences */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="currency">Currency</Label>
                      <Select
                        value={user.preferences.currency}
                        onValueChange={(value) => handlePreferenceChange('currency', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                          <SelectItem value="INR">INR (₹)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="theme">Theme</Label>
                      <Select value={isDarkMode ? 'dark' : 'light'} onValueChange={toggleTheme}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="light">
                            <div className="flex items-center">
                              <Sun className="h-4 w-4 mr-2" />
                              Light
                            </div>
                          </SelectItem>
                          <SelectItem value="dark">
                            <div className="flex items-center">
                              <Moon className="h-4 w-4 mr-2" />
                              Dark
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Toggles */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-base">
                          {user.preferences.elai5Mode ? '🧒' : '📚'} ELI5 Mode
                        </Label>
                        <p className="text-sm text-gray-600">
                          {user.preferences.elai5Mode
                            ? "Simple explanations for beginners"
                            : "Technical explanations for advanced users"
                          }
                        </p>
                      </div>
                      <Switch
                        checked={user.preferences.elai5Mode}
                        onCheckedChange={toggleELI5Mode}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-base">
                          {wallet.isDemoMode ? '🎭' : '🔴'} Demo Mode
                        </Label>
                        <p className="text-sm text-gray-600">
                          {wallet.isDemoMode
                            ? "Practice with testnet and fake money"
                            : "Use real cryptocurrency (mainnet)"
                          }
                        </p>
                      </div>
                      <Switch
                        checked={wallet.isDemoMode}
                        onCheckedChange={toggleDemoMode}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-base">
                          🔔 Notifications
                        </Label>
                        <p className="text-sm text-gray-600">
                          Get notified about transactions and security alerts
                        </p>
                      </div>
                      <Switch
                        checked={user.preferences.notifications}
                        onCheckedChange={(checked) => handlePreferenceChange('notifications', checked)}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Security Settings */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Shield className="h-5 w-5 mr-2" />
                    Security & Privacy
                  </CardTitle>
                  <CardDescription>
                    Keep your crypto safe with these security features
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Testnet Private Key for Sending (Hackathon) */}
                  <div className="space-y-2">
                    <Label htmlFor="sepoliaPk">Sepolia Testnet Private Key</Label>
                    <Input
                      id="sepoliaPk"
                      type="password"
                      placeholder="0x... (testnet only)"
                      value={localPk}
                      onChange={(e) => setLocalPk(e.target.value)}
                      className="h-12"
                      aria-describedby="sepoliaPkHelp"
                    />
                    <div className="flex items-center space-x-2">
                      <Button size="sm" onClick={handleSavePk}>
                        Save Key (Local)
                      </Button>
                      <span id="sepoliaPkHelp" className="text-xs text-gray-600">
                        Used only for Sepolia testnet sending during the hackathon. Stored in your browser.
                      </span>
                    </div>
                    {pkSaved && (
                      <p className="text-sm text-green-700">{pkSaved}</p>
                    )}
                    <Alert className="mt-2">
                      <Shield className="h-4 w-4" />
                      <AlertDescription>
                        Never use a mainnet private key here. For production, keys must be managed securely on the backend.
                      </AlertDescription>
                    </Alert>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <Button variant="outline" className="justify-start">
                      <Download className="h-4 w-4 mr-2" />
                      Export Wallet Data
                    </Button>
                    <Button variant="outline" className="justify-start">
                      <Upload className="h-4 w-4 mr-2" />
                      Import Wallet Data
                    </Button>
                  </div>

                  <div className="pt-4 border-t">
                    <h4 className="font-medium mb-3">Security Tips</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>• Never share your private keys or seed phrase</li>
                      <li>• Use strong passwords and enable 2FA when available</li>
                      <li>• Always verify addresses before sending crypto</li>
                      <li>• Keep your software and apps updated</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Achievements */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Trophy className="h-5 w-5 mr-2" />
                    Achievements
                  </CardTitle>
                  <CardDescription>
                    {completedAchievements} of {totalAchievements} unlocked
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span>{Math.round(achievementProgress)}%</span>
                    </div>
                    <Progress value={achievementProgress} />
                  </div>

                  <div className="space-y-3">
                    {achievements.map((achievement) => (
                      <div
                        key={achievement.id}
                        className={`flex items-center space-x-3 p-3 rounded-lg ${
                          achievement.unlocked
                            ? 'bg-green-50 border border-green-200'
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <span className="text-2xl">{achievement.icon}</span>
                        <div className="flex-1">
                          <p className={`font-medium text-sm ${
                            achievement.unlocked ? 'text-green-900' : 'text-gray-500'
                          }`}>
                            {achievement.name}
                          </p>
                          <p className="text-xs text-gray-600">
                            {achievement.description}
                          </p>
                        </div>
                        {achievement.unlocked && (
                          <Badge variant="secondary" className="text-xs">
                            ✓
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Learning Hub */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Book className="h-5 w-5 mr-2" />
                    Learning Hub
                  </CardTitle>
                  <CardDescription>
                    Learn about crypto at your own pace
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {learningTopics.map((topic, index) => (
                      <div
                        key={index}
                        className={`flex items-center justify-between p-3 rounded-lg ${
                          topic.completed
                            ? 'bg-green-50 border border-green-200'
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          {topic.completed ? (
                            <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                              <span className="text-xs text-green-600">✓</span>
                            </div>
                          ) : (
                            <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center">
                              <span className="text-xs text-gray-500">{index + 1}</span>
                            </div>
                          )}
                          <span className={`text-sm ${
                            topic.completed ? 'text-green-900' : 'text-gray-700'
                          }`}>
                            {topic.title}
                          </span>
                        </div>
                        <Button size="sm" variant="ghost">
                          <HelpCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t">
                    <Button className="w-full" variant="outline">
                      <Book className="h-4 w-4 mr-2" />
                      View All Tutorials
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
