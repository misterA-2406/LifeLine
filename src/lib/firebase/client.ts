import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAI, GoogleAIBackend } from 'firebase/ai';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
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
import type { AppCheckRuntimeStatus } from '../../contracts';
import firebaseConfig from '../../../firebase-applet-config.json';

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const firebaseProjectInfo = {
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  authDomain: firebaseConfig.authDomain,
};

export const APP_CHECK_STATUS_DESCRIPTIONS: Record<
  AppCheckRuntimeStatus,
  { label: string; explanation: string; badgeColor: string }
> = {
  recaptcha_active: {
    label: 'reCAPTCHA active',
    explanation:
      'App Check protection has been initialized with the configured reCAPTCHA provider (Enterprise or v3).',
    badgeColor: 'text-[#0F6242] bg-[#ECFDF3] border-[#A6DEC2]',
  },
  debug_token_active: {
    label: 'Debug token active',
    explanation:
      'Development/debug App Check mode is active. This is intended for testing, not production security.',
    badgeColor: 'text-[#B54708] bg-[#FFFAEB] border-[#FEDF89]',
  },
  pending_site_key: {
    label: 'Pending site key',
    explanation:
      'App Check has not been fully configured because the reCAPTCHA site key is missing.',
    badgeColor: 'text-[#525D69] bg-[#F2F4F7] border-[#D0D5DD]',
  },
  initialization_error: {
    label: 'Initialization error',
    explanation:
      'App Check initialization failed. Check the configuration and console for details.',
    badgeColor: 'text-[#B42318] bg-[#FEF3F2] border-[#FECDCA]',
  },
};

let appCheckInstance: AppCheck | null = null;
let resolvedAppCheckStatus: AppCheckRuntimeStatus = 'pending_site_key';
let appCheckWarningEmitted = false;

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
      // reCAPTCHA Enterprise keys must use ReCaptchaEnterpriseProvider; classic v3 keys use
      // ReCaptchaV3Provider. Default to Enterprise because Firebase console now issues
      // Enterprise score-based keys for App Check.
      const providerKind = (firebaseConfig.recaptchaProvider as string | undefined) || 'enterprise';
      appCheckInstance = initializeAppCheck(app, {
        provider:
          providerKind === 'v3'
            ? new ReCaptchaV3Provider(siteKey.trim())
            : new ReCaptchaEnterpriseProvider(siteKey.trim()),
        isTokenAutoRefreshEnabled: true,
      });
      resolvedAppCheckStatus = debugTokenEnv ? 'debug_token_active' : 'recaptcha_active';
    } catch (err) {
      console.warn('[Lifeline:AppCheck] Initialization error encountered.');
      resolvedAppCheckStatus = 'initialization_error';
    }
  } else if (debugTokenEnv && debugTokenEnv.trim().length > 0) {
    resolvedAppCheckStatus = 'debug_token_active';
  } else {
    resolvedAppCheckStatus = 'pending_site_key';
    if (!appCheckWarningEmitted) {
      appCheckWarningEmitted = true;
      console.warn(
        '[Lifeline:AppCheck] App Check site key not configured; running in pending_site_key mode.'
      );
    }
  }
}

export const appCheck = appCheckInstance;
export const appCheckStatus: AppCheckRuntimeStatus = resolvedAppCheckStatus;

// Firebase AI Logic MUST be created after App Check initializes. The AI SDK captures the
// App Check provider with getImmediate({ optional: true }) at construction time; creating it
// earlier silently disables the X-Firebase-AppCheck header on every Gemini request.
export const firebaseAI = getAI(app, { backend: new GoogleAIBackend() });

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
