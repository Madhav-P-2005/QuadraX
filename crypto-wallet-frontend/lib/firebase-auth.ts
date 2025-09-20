// Firebase Auth Service for Crypto Wallet Hackathon
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
  onAuthStateChanged,
  User,
  AuthError
} from 'firebase/auth';
import firebaseConfig from './firebase-config';

interface AuthUser {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  emailVerified: boolean
}

class FirebaseAuthService {
  private auth: any;
  private authStateListeners: ((user: AuthUser | null) => void)[] = []

  constructor() {
    try {
      // Validate configuration
      const isDemoMode = firebaseConfig.apiKey === "demo-api-key";
      if (isDemoMode) {
        console.warn("⚠️ Using demo Firebase config - authentication will be mocked");
        console.warn("💡 To enable real authentication:");
        console.warn("   1. Copy .env.local.example to .env.local");
        console.warn("   2. Add your Firebase config values from Firebase Console");
        console.warn("   3. Restart the development server");
      } else {
        console.log("✅ Firebase initialized with real configuration");
      }

      if (!isDemoMode) {
        const app = initializeApp(firebaseConfig);
        this.auth = getAuth(app);
        console.log('✅ Firebase Auth initialized successfully');
        console.log('🔗 Connected to Firebase project:', firebaseConfig.projectId);
      } else {
        this.auth = null;
      }
    } catch (error) {
      console.error('❌ Failed to initialize Firebase Auth:', error);
      console.warn('⚠️ Falling back to mock authentication');
      this.auth = null;
    }
  }

  private convertFirebaseUser(user: User | null): AuthUser | null {
    if (!user) return null;

    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      emailVerified: user.emailVerified
    };
  }

  async signUp(email: string, password: string, displayName?: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.auth) {
        // Mock signup for demo
        console.log('Mock signup:', email, displayName);
        return { success: true };
      }

      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Update display name if provided
      if (displayName && user) {
        await firebaseUpdateProfile(user, { displayName });
      }

      // Get ID token for backend verification
      const idToken = await user.getIdToken();

      // Verify token with backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ idToken }),
      });

      const verificationResult = await response.json();

      if (!verificationResult.success) {
        console.error('Backend verification failed:', verificationResult.message);
        return {
          success: false,
          error: verificationResult.message || 'Account creation verification failed'
        };
      }

      console.log('✅ User signed up and verified with backend');
      // Fire-and-forget auth event (non-blocking)
      try {
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/event`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'signup', email })
        }).catch(() => {})
      } catch {}
      return { success: true };
    } catch (error: any) {
      console.error('Signup error:', error);
      return {
        success: false,
        error: error.message || 'Failed to create account'
      };
    }
  }

  async signIn(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.auth) {
        // Mock signin for demo
        console.log('Mock signin:', email);
        return { success: true };
      }

      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);

      // Get ID token for backend verification
      const idToken = await userCredential.user.getIdToken();

      // Verify token with backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ idToken }),
      });

      const verificationResult = await response.json();

      if (!verificationResult.success) {
        console.error('Backend verification failed:', verificationResult.message);
        return {
          success: false,
          error: verificationResult.message || 'Authentication verification failed'
        };
      }

      console.log('✅ User signed in and verified with backend');
      // Fire-and-forget auth event (non-blocking)
      try {
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/event`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'signin', email })
        }).catch(() => {})
      } catch {}
      return { success: true };
    } catch (error: any) {
      console.error('Signin error:', error);
      return {
        success: false,
        error: error.message || 'Failed to sign in'
      };
    }
  }

  async signOut(): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.auth) {
        // Mock signout for demo
        console.log('Mock signout');
        return { success: true };
      }

      await firebaseSignOut(this.auth);
      return { success: true };
    } catch (error: any) {
      console.error('Signout error:', error);
      return {
        success: false,
        error: error.message || 'Failed to sign out'
      };
    }
  }

  async updateProfile(updates: any): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.auth || !this.auth.currentUser) {
        // Mock profile update for demo
        console.log('Mock profile update:', updates);
        return { success: true };
      }

      await firebaseUpdateProfile(this.auth.currentUser, updates);
      return { success: true };
    } catch (error: any) {
      console.error('Profile update error:', error);
      return {
        success: false,
        error: error.message || 'Failed to update profile'
      };
    }
  }

  getCurrentUser(): AuthUser | null {
    if (!this.auth) {
      // Return mock user for demo
      return {
        uid: 'demo-user-123',
        email: 'demo@cryptowallet.com',
        displayName: 'Demo User',
        photoURL: null,
        emailVerified: true
      };
    }

    const user = this.auth.currentUser;
    return this.convertFirebaseUser(user);
  }

  isAuthenticated(): boolean {
    if (!this.auth) {
      return true; // Mock authenticated for demo
    }

    return this.auth.currentUser !== null;
  }

  onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
    if (!this.auth) {
      // Mock auth state change for demo
      this.authStateListeners.push(callback);
      setTimeout(() => callback(this.getCurrentUser()), 100);

      return () => {
        const index = this.authStateListeners.indexOf(callback);
        if (index > -1) {
          this.authStateListeners.splice(index, 1);
        }
      };
    }

    const unsubscribe = onAuthStateChanged(this.auth, (user: User | null) => {
      const convertedUser = this.convertFirebaseUser(user);
      callback(convertedUser);
    });

    return unsubscribe;
  }

  // Get Firebase ID token for API calls
  async getIdToken(): Promise<string | null> {
    try {
      if (!this.auth) {
        // Return demo token for demo mode
        return 'demo-token';
      }

      const user = this.auth.currentUser;
      if (!user) {
        return null;
      }

      return await user.getIdToken();
    } catch (error) {
      console.error('Error getting ID token:', error);
      return null;
    }
  }
}

export const firebaseAuth = new FirebaseAuthService();
export default firebaseAuth;
