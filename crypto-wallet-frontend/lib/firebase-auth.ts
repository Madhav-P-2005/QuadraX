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
      // Initialize Firebase if config is valid
      if (firebaseConfig.apiKey !== 'demo-api-key') {
        const app = initializeApp(firebaseConfig);
        this.auth = getAuth(app);
        console.log('✅ Firebase initialized successfully');
      } else {
        console.warn('⚠️ Using demo Firebase config - authentication will be mocked');
        this.auth = null;
      }
    } catch (error) {
      console.error('❌ Failed to initialize Firebase:', error);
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

      await signInWithEmailAndPassword(this.auth, email, password);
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
      if (!this.auth || !this.auth.currentUser) {
        return null;
      }

      return await this.auth.currentUser.getIdToken();
    } catch (error) {
      console.error('Error getting ID token:', error);
      return null;
    }
  }
}

export const firebaseAuth = new FirebaseAuthService();
export default firebaseAuth;
