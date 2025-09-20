import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import React, { ReactNode } from 'react'
import './globals.css'
import { WalletProvider } from '../lib/wallet-context'
import { Navigation } from '../components/navigation'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'SPROUT-WALLET',
  description: 'SPROUT-WALLET — a beginner-friendly crypto wallet with simple explanations and safety features',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <WalletProvider>
          <Navigation />
          {children}
        </WalletProvider>
      </body>
    </html>
  )
}
