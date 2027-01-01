import type { FirebaseApp } from 'firebase/app';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

export declare const isFirebaseConfigured: boolean;
export declare const missingFirebaseEnvVars: string[];
export declare const app: FirebaseApp | null;
export declare const auth: Auth | null;
export declare const db: Firestore | null;
export declare const googleProvider: GoogleAuthProvider | null;
export default app;
