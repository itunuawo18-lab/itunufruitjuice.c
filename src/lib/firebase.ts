import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function getReadableErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          return 'Database quota has been reached for today. Please try again later.';
        }
        if (parsed.error.toLowerCase().includes('permission')) {
          return 'You do not have permission to perform this action.';
        }
        return parsed.error;
      }
    } catch {
      // Not a JSON error message
    }
    if (error.message.toLowerCase().includes('quota exceeded')) {
      return 'Database quota has been reached for today. Please try again later.';
    }
    if (error.message.toLowerCase().includes('popup-closed-by-user')) {
      return 'Sign-in window was closed before completing login.';
    }
    if (error.message.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not enabled yet. Enable Email/Password under Authentication > Sign-in method in your Firebase Console.';
    }
    if (
      error.message.includes('auth/invalid-credential') ||
      error.message.includes('auth/wrong-password') ||
      error.message.includes('auth/user-not-found')
    ) {
      return 'Incorrect email or password. Please verify the account exists in Firebase Authentication and try again.';
    }
    if (error.message.includes('auth/too-many-requests')) {
      return 'Too many sign-in attempts. Please wait a moment and try again.';
    }
    if (error.message.toLowerCase().includes('storage/unauthorized')) {
      return 'Only the verified administrator account can upload product images.';
    }
    if (error.message.toLowerCase().includes('storage/')) {
      return 'Could not upload the image. Please check that it is an image under 5MB and try again.';
    }
    return error.message || fallback;
  }
  return fallback;
}
