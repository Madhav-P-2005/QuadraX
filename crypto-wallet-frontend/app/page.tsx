// Create a minimal, working version of the wallet app
// This version focuses on functionality over complex styling

import Link from 'next/link'

const CryptoWalletApp = () => {
  return (
    <div className="min-h-screen bg-gray-100">
      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h2 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
            Welcome to <span className="text-green-600">SPROUT-WALLET</span>
          </h2>
          <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
            Simple, safe, and educational. Learn crypto while keeping your digital money secure.
            Perfect for beginners who want to explore blockchain safely.
          </p>

          <div className="mt-5 max-w-md mx-auto sm:flex sm:justify-center md:mt-8">
            <div className="rounded-md shadow">
              <Link href="/dashboard">
                <button className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700 md:py-4 md:text-lg md:px-10">
                  Start with SPROUT-WALLET →
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* Demo Balance Card */}
        <div className="mt-12 max-w-sm mx-auto">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="text-3xl">💰</div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Total Balance
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      $4,890.50
                    </dd>
                    <dd className="text-sm text-gray-600">
                      2.45 ETH
                    </dd>
                  </dl>
                </div>
              </div>
              <div className="mt-5 flex space-x-3">
                <Link href="/send">
                  <button className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
                    Send
                  </button>
                </Link>
                <Link href="/receive">
                  <button className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-green-700">
                    Receive
                  </button>
                </Link>
              </div>
              <div className="flex items-center space-x-4">
                <Link href="/login">
                  <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                    Sign In
                  </button>
                </Link>
                <Link href="/signup">
                  <button className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">
                    Sign Up
                  </button>
                </Link>
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-sm text-gray-500">
            💡 Try our demo mode - no real money needed!
          </p>
        </div>

        {/* Features */}
        <div className="mt-16">
          <div className="text-center">
            <h3 className="text-2xl font-extrabold text-gray-900">
              Why Choose SPROUT-WALLET?
            </h3>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-md bg-blue-500 text-white">
                <span className="text-xl">🔒</span>
              </div>
              <h4 className="mt-4 text-lg font-medium text-gray-900">
                Bank-Level Security
              </h4>
              <p className="mt-2 text-base text-gray-500">
                Your private keys never leave your device. We use industry-standard encryption
                and give you complete control over your crypto.
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-md bg-green-500 text-white">
                <span className="text-xl">👁️</span>
              </div>
              <h4 className="mt-4 text-lg font-medium text-gray-900">
                Learn as You Go
              </h4>
              <p className="mt-2 text-base text-gray-500">
                Every feature comes with simple explanations. Our "ELI5 Mode" breaks down
                complex crypto concepts into easy-to-understand language.
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-md bg-purple-500 text-white">
                <span className="text-xl">🎭</span>
              </div>
              <h4 className="mt-4 text-lg font-medium text-gray-900">
                Practice First
              </h4>
              <p className="mt-2 text-base text-gray-500">
                Start with our demo mode using fake money. Learn the ropes safely before
                using real crypto. No pressure, no risk.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-16 text-center">
          <div className="bg-blue-600 rounded-lg shadow-xl overflow-hidden">
            <div className="px-6 py-12 sm:px-12">
              <h3 className="text-3xl font-extrabold text-white">
                Ready to Start Your Crypto Journey?
              </h3>
              <p className="mt-4 text-lg text-blue-100">
                Join thousands of beginners who are safely exploring the world of cryptocurrency
                with confidence and knowledge.
              </p>
              <div className="mt-8">
                <Link href="/dashboard">
                  <button className="bg-white text-blue-600 px-8 py-3 rounded-md font-medium hover:bg-gray-100">
                    Create Your Free Wallet →
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-800">
        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
          <div className="xl:grid xl:grid-cols-3 xl:gap-8">
            <div className="space-y-8 xl:col-span-1">
              <div className="flex items-center">
                <span className="text-2xl">👛</span>
                <span className="ml-2 text-xl font-bold text-white">SPROUT-WALLET</span>
              </div>
              <p className="text-gray-400 text-base">
                Making crypto accessible and safe for everyone.
              </p>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-8 xl:mt-0 xl:col-span-2">
              <div className="md:grid md:grid-cols-2 md:gap-8">
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 tracking-wider uppercase">
                    Product
                  </h4>
                  <ul className="mt-4 space-y-4">
                    <li><a href="#" className="text-base text-gray-300 hover:text-white">Features</a></li>
                    <li><a href="#" className="text-base text-gray-300 hover:text-white">Security</a></li>
                    <li><a href="#" className="text-base text-gray-300 hover:text-white">Learn</a></li>
                  </ul>
                </div>
                <div className="mt-12 md:mt-0">
                  <h4 className="text-sm font-semibold text-gray-400 tracking-wider uppercase">
                    Support
                  </h4>
                  <ul className="mt-4 space-y-4">
                    <li><a href="#" className="text-base text-gray-300 hover:text-white">Help Center</a></li>
                    <li><a href="#" className="text-base text-gray-300 hover:text-white">Contact Us</a></li>
                    <li><a href="#" className="text-base text-gray-300 hover:text-white">Community</a></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-12 border-t border-gray-700 pt-8">
            <p className="text-base text-gray-400 xl:text-center">
              &copy; 2024 SPROUT-WALLET. Made with ❤️ for crypto beginners.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default CryptoWalletApp
