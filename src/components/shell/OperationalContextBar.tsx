import React, { useEffect, useState } from 'react';
import {
  Download,
  LogIn,
  LogOut,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import type { FirebaseRuntimeStatus, IncidentSession } from '../../contracts';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface OperationalContextBarProps {
  incidents: IncidentSession[];
  activeIncidentId: string;
  onSelectIncident: (id: string) => void;
  effectivelyOnline: boolean;
  forceLocal: boolean;
  pendingSyncCount: number;
  firebaseStatus: FirebaseRuntimeStatus;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
}

export const OperationalContextBar: React.FC<OperationalContextBarProps> = ({
  incidents,
  activeIncidentId,
  onSelectIncident,
  effectivelyOnline,
  forceLocal,
  pendingSyncCount,
  firebaseStatus,
  onSignInGoogle,
  onSignOutGoogle,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (!showIosGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIosGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIosGuide]);

  return (
    <>
      <div className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 min-w-0 max-w-full">
          {/* Active Incident Selector */}
          <div className="flex items-center gap-2 min-w-0 max-w-full">
            <label
              htmlFor="incident-selector"
              className="text-[11px] font-mono uppercase tracking-wider text-[#525D69] font-medium shrink-0"
            >
              Incident
            </label>
            <select
              id="incident-selector"
              data-testid="incident-selector"
              value={activeIncidentId}
              onChange={(e) => onSelectIncident(e.target.value)}
              className="min-w-0 max-w-[calc(100vw-8.5rem)] sm:max-w-[265px] truncate bg-[#F6F4EE] border border-[#D5CFC2] rounded-lg px-2.5 py-1.5 min-h-[36px] text-xs font-mono text-[#14191F] focus:border-[#0E5A50]"
            >
              {incidents.map((inc) => (
                <option key={inc.id} value={inc.id}>
                  {inc.id} — {inc.name}
                </option>
              ))}
            </select>
          </div>

          <span aria-hidden="true" className="hidden sm:inline text-[#DDD7CA]">
            |
          </span>

          {/* Live Connectivity & Guardrail Indicator */}
          <div
            data-testid="connectivity-status-badge"
            className={`flex items-center gap-2 font-mono font-medium whitespace-nowrap ${
              effectivelyOnline ? 'text-[#0F6242]' : 'text-[#8F4800]'
            }`}
          >
            <span
              data-testid="connectivity-pulse-dot"
              aria-hidden="true"
              className={`w-2 h-2 rounded-full shrink-0 ${
                effectivelyOnline ? 'bg-[#128056]' : 'bg-[#C47000] animate-pulse'
              }`}
            />
            {effectivelyOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {forceLocal
                    ? 'Online · Forced Local AI'
                    : 'Online · Hybrid AI Active'}
                </span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Offline · Airgap Shield Active</span>
              </>
            )}
          </div>

          <span aria-hidden="true" className="hidden md:inline text-[#DDD7CA]">
            ·
          </span>

          {/* Pending IndexedDB Sync Status */}
          <div
            data-testid="pending-sync-count"
            className={`font-mono tabular-nums whitespace-nowrap ${
              pendingSyncCount === 0 ? 'text-[#525D69]' : 'text-[#9A5504] font-semibold'
            }`}
          >
            {pendingSyncCount === 0
              ? 'IndexedDB synchronized'
              : `${pendingSyncCount} pending local sync`}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[#525D69]">
          {effectivelyOnline ? (
            firebaseStatus.userUid ? (
              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-mono text-[#0F6242] font-medium truncate max-w-[160px]">
                  {firebaseStatus.userEmail ?? 'Firestore Connected'}
                </span>
                <button
                  type="button"
                  data-testid="firebase-signout-btn"
                  onClick={() => void onSignOutGoogle()}
                  className="flex items-center gap-1 text-[#525D69] hover:text-[#14191F] cursor-pointer underline underline-offset-2 whitespace-nowrap"
                >
                  <LogOut className="w-3 h-3" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="firebase-signin-btn"
                onClick={() => void onSignInGoogle()}
                className="flex items-center gap-1.5 text-[#0E5A50] hover:text-[#0B4941] font-semibold cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign in for Cloud Firestore</span>
              </button>
            )
          ) : null}

          {!isInstalled && isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="flex items-center gap-1.5 text-[#0E5A50] hover:text-[#0B4941] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Install PWA</span>
            </button>
          ) : null}

          {!isInstalled && !isInstallable && isIOS ? (
            <button
              type="button"
              onClick={() => setShowIosGuide(true)}
              className="flex items-center gap-1.5 text-[#0E5A50] hover:text-[#0B4941] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Install on iOS</span>
            </button>
          ) : null}

          <span
            data-testid="clinical-disclaimer-banner"
            className="hidden xl:inline text-[11px] text-[#525D69] whitespace-nowrap"
          >
            Synthetic EMS simulation · START_ADULT_V1
          </span>
        </div>
      </div>

      {showIosGuide ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-ctx-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#DDD7CA] p-6 shadow-xl">
            <h3 id="ios-install-ctx-title" className="text-base font-semibold text-[#14191F]">
              Install Lifeline Hybrid on iOS
            </h3>
            <p className="mt-2 text-sm text-[#525D69] leading-relaxed">
              1. Tap the Share icon in the Safari toolbar.
              <br />
              2. Scroll down and select Add to Home Screen for offline field readiness.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0E5A50] text-white font-semibold text-sm hover:bg-[#0B4941] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};
