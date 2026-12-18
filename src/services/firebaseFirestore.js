import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { app, isFirebaseConfigured } from './firebase';

let db = null;

if (isFirebaseConfigured) {
  db = getFirestore(app);

  if (
    import.meta.env.VITE_USE_EMULATORS === 'true' &&
    !globalThis.__FIREBASE_FIRESTORE_EMULATOR_CONNECTED__
  ) {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    globalThis.__FIREBASE_FIRESTORE_EMULATOR_CONNECTED__ = true;
  }
}

export { db };
