import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase, ref, onValue } from "firebase/database";
import { getStorage } from "firebase/storage";

export const firebaseConfig = {
  apiKey: "AIzaSyCzqmBMJ9_n6k2peJ9MS_Qniwsh9UXMYiM",
  authDomain: "color-trading-86605.firebaseapp.com",
  databaseURL: "https://color-trading-86605-default-rtdb.firebaseio.com",
  projectId: "color-trading-86605",
  storageBucket: "color-trading-86605.firebasestorage.app",
  messagingSenderId: "902777156860",
  appId: "1:902777156860:web:4c04fd80144aabef7b5379",
  measurementId: "G-SV2QR2LM6F"
};

export const app = !getApps().length
  ? initializeApp(firebaseConfig)
  : getApp();

// Primary Realtime Database export and 'db' alias for full compatibility
export const database = getDatabase(app, firebaseConfig.databaseURL);
export const db = database;

export const auth = getAuth(app);
export const storage = getStorage(app);

// Realtime Database connection health status monitor
const connectedRef = ref(database, ".info/connected");
onValue(connectedRef, (snap) => {
  if (snap.val() === true) {
    console.log("⚡ Connected to Firebase Realtime Database (color-trading-d32af) successfully.");
  }
});
