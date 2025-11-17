// src/config/firebase.js
// Firebase initialisation and exports for Auth & Firestore

import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported as analyticsIsSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase config (aap ne jo values provide ki thi)
const firebaseConfig = {
  apiKey: "AIzaSyC6iihIa_rCjobv63B2PukbN7SPMzZMcw4",
  authDomain: "competitionapp-40d92.firebaseapp.com",
  projectId: "competitionapp-40d92",
  storageBucket: "competitionapp-40d92.firebasestorage.app",
  messagingSenderId: "63809151212",
  appId: "1:63809151212:web:72974856591ef82e5d85c9",
  measurementId: "G-99ZRPDG961"
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Initialize Analytics only if supported (prevents errors in some environments)
let analytics = null;
analyticsIsSupported()
  .then((supported) => {
    if (supported) {
      try {
        analytics = getAnalytics(app);
      } catch (e) {
        console.warn("Firebase analytics init failed:", e);
      }
    }
  })
  .catch(() => {
    // ignore analytics support check errors
  });

// Initialize Auth and Firestore and export them
export const auth = getAuth(app);
export const db = getFirestore(app);

export { app, analytics };
export default app;
