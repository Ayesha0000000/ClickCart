import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC6iihIa_rCjobv63B2PukbN7SPMzZMcw4",
  authDomain: "competitionapp-40d92.firebaseapp.com",
  projectId: "competitionapp-40d92",
  storageBucket: "competitionapp-40d92.firebasestorage.app",
  messagingSenderId: "63809151212",
  appId: "1:63809151212:web:72974856591ef82e5d85c9",
  measurementId: "G-99ZRPDG961"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;