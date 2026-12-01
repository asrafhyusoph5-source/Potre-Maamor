import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyBFLIrySqe6v1Ey6SUgJmNh-_MGfVRzKwQ',
  authDomain: 'potre-maamor.firebaseapp.com',
  projectId: 'potre-maamor',
  storageBucket: 'potre-maamor.firebasestorage.app',
  messagingSenderId: '268149727167',
  appId: '1:268149727167:web:b7cb0050560aaabba84b0a',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function getSecondaryAuth() {
  const existing = getApps().find((a) => a.name === 'secondary');
  const secondaryApp = existing || initializeApp(firebaseConfig, 'secondary');
  return getAuth(secondaryApp);
}
