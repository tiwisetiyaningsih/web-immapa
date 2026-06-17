// Import Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyBjlwis1vCdzeCl59VpS80SGm93DGg-ZTk",
  authDomain: "web-immapa.firebaseapp.com",
  projectId: "web-immapa",
  storageBucket: "web-immapa.firebasestorage.app",
  messagingSenderId: "944971357610",
  appId: "1:944971357610:web:c53c4c1b0db3a34e7fdfd3",
  measurementId: "G-M4G6MHKR55"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);