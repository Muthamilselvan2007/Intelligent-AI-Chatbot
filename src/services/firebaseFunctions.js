import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { app, isFirebaseConfigured } from './firebase';

const functionsRegion = import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || 'us-central1';
let functions = null;

if (isFirebaseConfigured) {
  functions = getFunctions(app, functionsRegion);

  if (
    import.meta.env.VITE_USE_EMULATORS === 'true' &&
    !globalThis.__FIREBASE_FUNCTIONS_EMULATOR_CONNECTED__
  ) {
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    globalThis.__FIREBASE_FUNCTIONS_EMULATOR_CONNECTED__ = true;
  }
}

export { functions };
