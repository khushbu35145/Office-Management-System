import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC-r6ulskmQvsZzSeX0jnKS8GIqR1G7tR4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'thinkwaremanagement.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'thinkwaremanagement',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'thinkwaremanagement.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '989004825096',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:989004825096:web:2a54938257bcfc326ec7bd',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-NNNR61NMCG',
};

const firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const firestoreDb = getFirestore(firebaseApp);

export { firebaseApp, firestoreDb, firebaseConfig };
