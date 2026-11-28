import React, { useState } from 'react';
import {
  ClipboardList,
  Cpu,
  LayoutGrid,
  Play,
  Radio,
  ShieldAlert,
  Stethoscope,
  WifiOff,
  X,
} from 'lucide-react';

export type NavTab = 'operations' | 'intake' | 'queue' | 'offline';

interface AppHeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  effectivelyOnline: boolean;
  simulateBlackout: boolean;
  onToggleBlackout: () => void;
  pendingSyncCount: number;
  statusBanner: { type: 'info' | 'success' | 'warning' | 'error'; message: string } | null;
  onDismissBanner: () => void;
  onOpenDemoModal?: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  mobileLabel: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'operations', label: 'Field Stage', mobileLabel: 'Stage', Icon: LayoutGrid },
  { id: 'intake', label: 'Patient Intake', mobileLabel: 'Intake', Icon: Stethoscope },
  { id: 'queue', label: 'Triage Queue', mobileLabel: 'Queue', Icon: ClipboardList },
  { id: 'offline', label: 'Resilience & AI', mobileLabel: 'System', Icon: Cpu },
];

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  onSelectTab,
  effectivelyOnline,
  simulateBlackout,
  onToggleBlackout,
  pendingSyncCount,
  statusBanner,
  onDismissBanner,
  onOpenDemoModal,
}) => {
  const [showIosGuide, setShowIosGuide] = useState(false);

  return (
    <>
      <header className="md:sticky md:top-0 z-40 bg-[#FFFFFF]/95 md:backdrop-blur-sm border-b border-[#DDD7CA]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 h-14 flex items-center justify-between gap-2 lg:gap-4">
          {/* Zone 1: Custom Lifeline Emblem & Wordmark */}
          <a
            href="#operations"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('operations');
            }}
            className="flex items-center gap-2.5 text-[#14191F] whitespace-nowrap shrink-0 group"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-lg bg-[#0E5A50] text-white flex items-center justify-center shadow-xs transition-transform duration-200 group-hover:scale-[1.03]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 4v16M4 12h4.2l1.8-3.8 3.6 7.6 1.8-3.8H20"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-[15px] font-bold tracking-tight text-[#14191F]">
                Lifeline Hybrid
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#525D69] mt-0.5 hidden lg:block">
                Field Triage System
              </span>
            </span>
          </a>

          {/* Zone 2: Concise Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-3.5 lg:gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-4 text-xs lg:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'text-[#0E5A50] font-semibold'
                      : 'text-[#525D69] hover:text-[#14191F]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'queue' && pendingSyncCount > 0 ? (
                    <span className="font-mono text-[11px] tabular-nums text-[#9A5504] font-semibold">
                      ({pendingSyncCount})
                    </span>
                  ) : null}
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0E5A50]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Tactical Action */}
          <div className="flex items-center gap-2 shrink-0">
            {onOpenDemoModal ? (
              <button
                type="button"
                onClick={onOpenDemoModal}
                className="min-h-[44px] md:min-h-[38px] px-3.5 py-2 rounded-lg bg-[#0E5A50] text-white hover:bg-[#0B4941] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                <span>Watch Demo</span>
              </button>
            ) : null}
            <button
              type="button"
              data-testid="simulate-offline-toggle"
              onClick={onToggleBlackout}
              aria-pressed={simulateBlackout}
              className={`min-h-[44px] md:min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 border cursor-pointer ${
                simulateBlackout
                  ? 'bg-[#FFF7E6] border-[#E0A94F] text-[#8F4800] hover:bg-[#FDECC8]'
                  : 'bg-[#F6F4EE] border-[#D5CFC2] text-[#14191F] hover:border-[#0E5A50] hover:text-[#0E5A50]'
              }`}
            >
              {simulateBlackout ? (
                <>
                  <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Restore Comms</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Simulate Blackout</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dynamic Status / Airgap Alert Strip (Only shown when active) */}
        {(!effectivelyOnline || statusBanner) && (
          <div
            data-testid="system-state-banner"
            role="status"
            className={`border-t text-xs px-4 sm:px-8 py-2 ${
              !effectivelyOnline
                ? 'bg-[#FFF7E6] border-[#F2C97D] text-[#783B00]'
                : statusBanner?.type === 'error'
                ? 'bg-[#FEF3F2] border-[#FECDCA] text-[#912018]'
                : statusBanner?.type === 'warning'
                ? 'bg-[#FFFAEB] border-[#FEDF89] text-[#8F4800]'
                : 'bg-[#EDF7F4] border-[#BBE0D6] text-[#0E5A50]'
            }`}
          >
            <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 min-w-0">
                {!effectivelyOnline ? (
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : null}
                <p className="font-medium truncate sm:whitespace-normal">
                  {!effectivelyOnline
                    ? 'Airgap Shield active: cloud calls are blocked at pre-flight. Assessments execute locally and write ahead to IndexedDB.'
                    : statusBanner?.message}
                </p>
              </div>
              {statusBanner && effectivelyOnline ? (
                <button
                  type="button"
                  onClick={onDismissBanner}
                  aria-label="Dismiss status notice"
                  className="min-h-[28px] px-2 text-xs font-medium underline underline-offset-2 opacity-80 hover:opacity-100 shrink-0 cursor-pointer flex items-center gap-1"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Dismiss</span>
                </button>
              ) : null}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation (56px fixed bar, <15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-t border-[#DDD7CA] grid grid-cols-4 h-14"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium min-h-[44px] cursor-pointer transition-colors ${
                isActive
                  ? 'text-[#0E5A50] bg-[#EFECE4]/65 font-semibold'
                  : 'text-[#525D69]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden={true} />
              <span>
                {item.mobileLabel}
                {item.id === 'queue' && pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
              </span>
            </button>
          );
        })}
      </nav>

      {/* iOS Safari Install Guide Modal (accessible via global trigger if used) */}
      {showIosGuide ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#DDD7CA] p-6 shadow-xl">
            <h3 id="ios-install-title" className="text-base font-semibold text-[#14191F]">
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
