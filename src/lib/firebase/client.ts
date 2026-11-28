import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAI, GoogleAIBackend } from 'firebase/ai';
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import {
  fetchAndActivate,
  getBoolean,
  getRemoteConfig,
  type RemoteConfig,
} from 'firebase/remote-config';
import firebaseConfig from '../../../firebase-applet-config.json';

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const firebaseAI = getAI(app, { backend: new GoogleAIBackend() });

export const firebaseProjectInfo = {
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  authDomain: firebaseConfig.authDomain,
};

let appCheckInstance: AppCheck | null = null;
let resolvedAppCheckStatus: 'recaptcha_active' | 'debug_token_active' | 'pending_site_key' =
  'pending_site_key';

if (typeof window !== 'undefined') {
  const debugTokenEnv = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN as string | undefined;
  const siteKey =
    (import.meta.env.VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY as string | undefined) ||
    firebaseConfig.recaptchaSiteKey ||
    '';

  if (debugTokenEnv && debugTokenEnv.trim().length > 0) {
    (globalThis as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN =
      debugTokenEnv.trim() === 'true' ? true : debugTokenEnv.trim();
  }

  if (siteKey.trim().length > 0) {
    try {
      appCheckInstance = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(siteKey.trim()),
        isTokenAutoRefreshEnabled: true,
      });
      resolvedAppCheckStatus = debugTokenEnv ? 'debug_token_active' : 'recaptcha_active';
    } catch {
      resolvedAppCheckStatus = 'pending_site_key';
    }
  } else if (debugTokenEnv) {
    resolvedAppCheckStatus = 'debug_token_active';
  }
}

export const appCheck = appCheckInstance;
export const appCheckStatus = resolvedAppCheckStatus;

export let remoteConfig: RemoteConfig | null = null;
if (typeof window !== 'undefined') {
  try {
    remoteConfig = getRemoteConfig(app);
    remoteConfig.settings.minimumFetchIntervalMillis = 60_000;
    remoteConfig.defaultConfig = {
      force_local_inference: false,
    };
  } catch {
    remoteConfig = null;
  }
}

export async function fetchRemoteForceLocal(isOnline: boolean): Promise<{
  forceLocal: boolean;
  source: 'remote' | 'default' | 'error';
}> {
  if (!remoteConfig) {
    return { forceLocal: false, source: 'default' };
  }
  if (!isOnline) {
    try {
      return {
        forceLocal: getBoolean(remoteConfig, 'force_local_inference'),
        source: 'default',
      };
    } catch {
      return { forceLocal: false, source: 'default' };
    }
  }
  try {
    const activated = await fetchAndActivate(remoteConfig);
    const val = getBoolean(remoteConfig, 'force_local_inference');
    return { forceLocal: val, source: activated ? 'remote' : 'default' };
  } catch {
    return { forceLocal: false, source: 'error' };
  }
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client offline).');
      return false;
    }
    // Permission denied on default-deny /test/connection still proves live reachability
    return true;
  }
}
