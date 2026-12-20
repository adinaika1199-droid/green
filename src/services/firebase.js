import { initializeApp } from 'firebase/app'
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getFunctions } from 'firebase/functions'

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBtkPQMFVBCnMW4c57Wn7KF-XR3QpZDdD4',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'green-world-1e951.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'green-world-1e951',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'green-world-1e951.firebasestorage.app',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '996619150820',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:996619150820:web:03dd8d0f35fce63890d3f1',
}

export const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean)
export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null
export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null
export const storage = app ? getStorage(app) : null
export const functions = app ? getFunctions(app) : null

// Ensure the auth session persists across browser tabs and page refreshes
// (browserLocalPersistence is the default, but we set it explicitly so it's
// guaranteed even if the Firebase SDK default ever changes)
if (auth) {
    setPersistence(auth, browserLocalPersistence).catch(() => {/* non-critical */ })
}
