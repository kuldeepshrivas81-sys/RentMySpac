import { auth } from '@/src/services/firebase/config';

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

export function formatFirebaseError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback;
  const raw = error instanceof Error ? error.message : String(error);
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code?: unknown }).code || '') : '';

  // Try parsing structured FirestoreErrorInfo JSON
  let parsedErrorText = raw;
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      if (parsed && typeof parsed.error === 'string') {
        parsedErrorText = parsed.error;
      }
    } catch {
      // Keep raw string
    }
  }

  const combined = `${code} ${parsedErrorText}`.toLowerCase();
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  if (combined.includes('auth/unauthorized-domain')) {
    return `Sign-In blocked: "${host}" is not added to Firebase Authorized Domains. Open Firebase Console -> Authentication -> Settings -> Authorized domains and add "${host}".`;
  }
  if (combined.includes('auth/popup-blocked')) {
    return 'Google Sign-In popup was blocked by your browser. Please allow popups for this site and click "Continue with Google" again.';
  }
  if (combined.includes('auth/popup-closed-by-user') || combined.includes('auth/cancelled-popup-request')) {
    return 'Sign-In popup was closed before completing login. Please try again.';
  }
  if (combined.includes('auth/operation-not-allowed')) {
    return 'Google Sign-In provider is not enabled in Firebase Authentication. Enable Google under Firebase Console -> Authentication -> Sign-in method.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error while connecting to Google Sign-In. Please check your internet connection and retry.';
  }
  if (combined.includes('auth/internal-error')) {
    return `Firebase Authentication configuration error on "${host}". Verify Firebase API key & Google OAuth client in Firebase Console.`;
  }
  if (combined.includes('quota exceeded')) {
    return 'Daily Firebase free-tier quota exceeded. Please try again after quota reset or upgrade the Firebase plan.';
  }
  if (combined.includes('the client is offline') || combined.includes('unavailable')) {
    return 'Unable to reach Firebase Firestore (database offline or unreachable). Check your internet connection or Firebase database configuration.';
  }
  if (combined.includes('permission-denied') || combined.includes('missing or insufficient permissions')) {
    return 'Firebase permission denied. Please verify you are signed in with a verified Google account and that Firestore Security Rules (firestore.rules) are deployed to this Firebase project.';
  }
  if (combined.includes('storage/unauthorized')) {
    return 'Firebase Storage upload permission denied. Please ensure the backend server (/api/uploads/property-image) is running or configure Firebase Storage rules.';
  }

  return parsedErrorText || fallback;
}
