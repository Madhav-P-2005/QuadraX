'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useWallet } from '@/lib/wallet-context'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { LogOut } from 'lucide-react'

export const Navigation = () => {
  const pathname = usePathname()
  const { user, logout, isLoading } = useWallet()

  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/send', label: 'Send' },
    { href: '/receive', label: 'Receive' },
    { href: '/history', label: 'History' },
    { href: '/settings', label: 'Settings' },
  ]

  const handleLogout = async () => {
    await logout()
  }

  return (
    <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
              <div className="text-2xl">👛</div>
              <span className="text-xl font-bold text-gray-900">SPROUT-WALLET</span>
            </Link>
          </div>

          <div className="flex items-center space-x-6">
            {/* Navigation Links - only show if authenticated */}
            {user && (
              <div className="hidden md:flex items-center space-x-1">
                {navItems.slice(1).map((item) => ( // Skip Home for cleaner nav
                  <Link key={item.href} href={item.href}>
                    <button
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        pathname === item.href
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  </Link>
                ))}
              </div>
            )}

            {/* Authentication Section */}
            {user ? (
              // Authenticated User Menu
              <div className="flex items-center space-x-3">
                <div className="hidden md:flex items-center space-x-2">
                  <Avatar className="h-8 w-8 ring-2 ring-blue-100">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="bg-blue-600 text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <div className="text-sm font-medium text-gray-900">{user.name}</div>
                    <div className="text-xs text-gray-500">{user.email}</div>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  disabled={isLoading}
                  className="flex items-center space-x-2 px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              // Unauthenticated User - Show Login/Signup buttons
              <div className="flex items-center space-x-3">
                <Link href="/login">
                  <button className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors">
                    Sign In
                  </button>
                </Link>
                <Link href="/signup">
                  <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors">
                    Sign Up
                  </button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation - only show if authenticated */}
        {user && (
          <div className="md:hidden border-t border-gray-200 py-2">
            <div className="flex justify-center space-x-2">
              {navItems.slice(1).map((item) => (
                <Link key={item.href} href={item.href}>
                  <button
                    className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                      pathname === item.href
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    {item.label}
                  </button>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
