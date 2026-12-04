import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore/lite";
import type { Functions } from "firebase/functions";

// The Firebase web config is public by design (security comes from the rules),
// so it lives in code. VITE_FIREBASE_* variables can still override it.
const env = import.meta.env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyAotHSMFUe1IWDxVl1QFrVxaQC50gpeCqE",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "ne-time-digital.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "ne-time-digital",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "ne-time-digital.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1052900188237",
  appId: env.VITE_FIREBASE_APP_ID || "1:1052900188237:web:0b70b6fa5bdb70ae283c04",
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || "G-PP6KGVTSLL",
};

export const FUNCTIONS_REGION = "asia-south1";
export const useEmulators = env.VITE_USE_EMULATORS === "1";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

// Analytics is loaded lazily so it never blocks the first paint.
if (!useEmulators && firebaseConfig.measurementId && typeof window !== "undefined") {
  import("firebase/analytics")
    .then(async ({ getAnalytics, isSupported }) => {
      if (await isSupported()) getAnalytics(app);
    })
    .catch(() => {});
}

let functionsPromise: Promise<Functions> | null = null;

/** Cloud Functions client, loaded on first use (forms, CMS team page). */
export function getFunctionsClient(): Promise<Functions> {
  functionsPromise ??= import("firebase/functions").then(
    ({ getFunctions, connectFunctionsEmulator }) => {
      const functions = getFunctions(app, FUNCTIONS_REGION);
      if (useEmulators) connectFunctionsEmulator(functions, "127.0.0.1", 5001);
      return functions;
    },
  );
  return functionsPromise;
}

/** Call a callable Cloud Function. */
export async function callFunction<I, O>(name: string, data: I): Promise<O> {
  const [{ httpsCallable }, functions] = await Promise.all([
    import("firebase/functions"),
    getFunctionsClient(),
  ]);
  return (await httpsCallable<I, O>(functions, name)(data)).data;
}

export { app, auth, db, googleProvider };
