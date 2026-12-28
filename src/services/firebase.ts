import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
// CRITICAL: explicitly pass firestoreDatabaseId from provisioned config
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const firebaseApp = app;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  _path: string | null
): never {
  const code = (error as { code?: string })?.code ?? '';
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  let safeMessage = 'Unable to complete this request right now. Please try again.';
  if (code === 'permission-denied' || lower.includes('missing or insufficient permissions')) {
    safeMessage = 'Missing or insufficient permissions for this store account.';
  } else if (code === 'resource-exhausted' || lower.includes('quota exceeded')) {
    safeMessage = 'Daily database limit reached. Please try again tomorrow.';
  } else if (code === 'unavailable' || lower.includes('offline')) {
    safeMessage = 'You appear to be offline. Reconnect and try again.';
  } else if (code === 'unauthenticated') {
    safeMessage = 'Your session has expired. Please sign in again.';
  }

  console.error('Firestore operation failed:', { operationType, code: code || 'unknown' });
  throw new Error(safeMessage);
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}


// Separate Firebase project used only for FCM push delivery.
const pushFirebaseConfig = {
  apiKey: "AIzaSyDJm6L8q4V60P-_0NMk7ojoSZSgnFSfKCE",
  authDomain: "gypcraft-push.firebaseapp.com",
  projectId: "gypcraft-push",
  storageBucket: "gypcraft-push.firebasestorage.app",
  messagingSenderId: "71353446943",
  appId: "1:71353446943:web:17b937b6209c89a4e3db2a",
  measurementId: "G-D5QX6155FB"
};
export const pushFirebaseApp = initializeApp(pushFirebaseConfig, 'gypcraft-push');
