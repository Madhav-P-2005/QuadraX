// Firebase configuration for Crypto Wallet Hackathon
// Uses environment variables for security

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "demo-api-key",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "crypto-wallet-hackathon.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "crypto-wallet-hackathon",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "crypto-wallet-hackathon.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "123456789012",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:123456789012:web:demo-app-id"
};

// Validate configuration
if (firebaseConfig.apiKey === "demo-api-key") {
  console.warn("⚠️ Using demo Firebase config. Set NEXT_PUBLIC_FIREBASE_* environment variables for real authentication.");
}

export default firebaseConfig;
