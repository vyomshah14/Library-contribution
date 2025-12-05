import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// NOTE: Firestore imports removed to prevent "Permission Denied" errors 
// because the API is not enabled on the cloud project.
// We are using a robust LocalStorage implementation instead.

const firebaseConfig = {
  apiKey: "AIzaSyC9S2qy2O-UFDeip0cDxyrE3-dei5xvI0s",
  authDomain: "first-project-a77e1.firebaseapp.com",
  projectId: "first-project-a77e1",
  storageBucket: "first-project-a77e1.firebasestorage.app",
  messagingSenderId: "186746912324",
  appId: "1:186746912324:web:918e65e7eb9363333ec611"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Helper to handle local data persistence
const saveToLocalBackup = (uid: string, data: any) => {
  try {
    const key = `libraraiyan_user_${uid}`;
    const existing = localStorage.getItem(key);
    const existingData = existing ? JSON.parse(existing) : {};
    const newData = { ...existingData, ...data };
    localStorage.setItem(key, JSON.stringify(newData));
  } catch (e) {
    console.warn("Local storage save failed", e);
  }
};

const getFromLocalBackup = (uid: string) => {
  try {
    const key = `libraraiyan_user_${uid}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
};

export const createUserDocument = async (uid: string, data: any) => {
  if (!uid) return;
  // Pure local storage implementation
  saveToLocalBackup(uid, data);
  // Return a resolved promise to mimic async DB call
  return Promise.resolve();
};

export const getUserDocument = async (uid: string) => {
  if (!uid) return null;
  // Pure local storage implementation
  const data = getFromLocalBackup(uid);
  return Promise.resolve(data);
};

export const getAllUsers = async () => {
  const usersMap = new Map();

  // Pure local storage implementation
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('libraraiyan_user_')) {
        const uid = key.replace('libraraiyan_user_', '');
        const data = JSON.parse(localStorage.getItem(key) || '{}');
        usersMap.set(uid, { uid, ...data });
      }
    }
  } catch (e) {
    console.warn("Error reading local storage users", e);
  }

  return Promise.resolve(Array.from(usersMap.values()));
};