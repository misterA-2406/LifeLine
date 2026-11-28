import React, { useState } from 'react';
import { Mic, MicOff, Send, Sparkles, Zap } from 'lucide-react';
import type { PresetScenario } from '../../contracts';
import type { LoadingStep } from '../../hooks/useLifelineState';
import { useVoiceIntake } from '../../hooks/useVoiceIntake';
import { PRESET_SCENARIOS } from '../../lib/triage/presets';

interface TriageIntakePanelProps {
  narrative: string;
  onNarrativeChange: (val: string) => void;
  patientLabel: string;
  onPatientLabelChange: (val: string) => void;
  activePresetId?: string;
  onSelectPreset: (preset: PresetScenario) => void;
  loadingStep: LoadingStep;
  effectivelyOnline: boolean;
  onSubmit: (channel: 'text' | 'voice' | 'preset') => Promise<void>;
}

const RPM_SHORTCUTS: Array<{ label: string; snippet: string }> = [
  { label: 'Ambulatory', snippet: 'Patient is ambulatory walking wounded.' },
  { label: 'RR > 30', snippet: 'Respiratory rate 36 breaths/min.' },
  { label: 'Pulse Absent', snippet: 'Radial pulse absent.' },
  { label: 'Altered Mental', snippet: 'Altered mental status, unable to follow commands.' },
  { label: 'Apneic', snippet: 'Not breathing spontaneously (apneic).' },
  { label: 'Cap Refill > 2s', snippet: 'Capillary refill 4 seconds.' },
];

export const TriageIntakePanel: React.FC<TriageIntakePanelProps> = ({
  narrative,
  onNarrativeChange,
  patientLabel,
  onPatientLabelChange,
  activePresetId,
  onSelectPreset,
  loadingStep,
  effectivelyOnline,
  onSubmit,
}) => {
  const [channel, setChannel] = useState<'text' | 'voice' | 'preset'>(
    activePresetId ? 'preset' : 'text'
  );
  const [formError, setFormError] = useState<string | null>(null);

  const { isSupported: voiceSupported, isListening, voiceError, toggleListening } =
    useVoiceIntake((spoken) => {
      setChannel('voice');
      onNarrativeChange(narrative ? `${narrative.trim()} ${spoken}` : spoken);
    });

  const appendShortcut = (snippet: string) => {
    setFormError(null);
    setChannel('text');
    const trimmed = narrative.trim();
    if (trimmed.toLowerCase().includes(snippet.toLowerCase())) return;
    onNarrativeChange(trimmed ? `${trimmed} ${snippet}` : snippet);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (narrative.trim().length < 3) {
      setFormError('Enter field observations or select a disaster preset above.');
      return;
    }
    try {
      await onSubmit(activePresetId ? 'preset' : channel);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process triage intake.');
    }
  };

  const isBusy = loadingStep !== 'idle';

  return (
    <section
      aria-labelledby="intake-panel-heading"
      className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#0E5A50] font-semibold">
              Step 1 · Responder Input
            </div>
            <h2
              id="intake-panel-heading"
              className="mt-1 font-display text-lg font-bold text-[#14191F]"
            >
              Rapid Field Intake &amp; Voice Triage
            </h2>
            <p className="text-xs text-[#525D69] mt-0.5">
              Speak or type raw field notes; structured vitals feed deterministic START evaluation.
            </p>
          </div>

          <button
            type="button"
            data-testid="voice-intake-btn"
            onClick={toggleListening}
            className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isListening
                ? 'bg-[#FEF3F2] border-[#F04438] text-[#B42318]'
                : 'bg-[#F6F4EE] border-[#D5CFC2] text-[#14191F] hover:border-[#0E5A50] hover:text-[#0E5A50]'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stop Listening</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
                <span>{voiceSupported ? 'Voice Dictation' : 'Voice Unavailable'}</span>
              </>
            )}
          </button>
        </div>

        {/* Active-Only Live Dictation Status */}
        {isListening ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-[#EDF7F4] border border-[#0E5A50]/40 px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#0E5A50]"
          >
            <div className="flex items-center gap-2.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B42318] animate-pulse" aria-hidden="true" />
              <span>Listening via browser SpeechRecognition — speak patient vitals clearly.</span>
            </div>
            <span className="font-mono text-[11px] uppercase font-semibold">Live</span>
          </div>
        ) : null}

        {voiceError ? (
          <p className="text-xs font-medium text-[#9A5504] bg-[#FFFAEB] border border-[#FEDF89] rounded-lg px-3 py-2">
            {voiceError}
          </p>
        ) : null}

        {/* 3 Preset MCI Scenarios */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider font-medium text-[#525D69]">
            Instant Mass-Casualty Scenarios
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PRESET_SCENARIOS.map((preset) => {
              const selected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`preset-btn-${preset.id}`}
                  onClick={() => {
                    setFormError(null);
                    setChannel('preset');
                    onSelectPreset(preset);
                  }}
                  className={`min-h-[48px] text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#EDF7F4] border-[#0E5A50] text-[#0E5A50]'
                      : 'bg-[#F6F4EE]/80 border-[#E2DDD2] text-[#14191F] hover:border-[#0E5A50]/50 hover:bg-[#FFFFFF]'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{preset.title}</div>
                  <div className="text-[11px] text-[#525D69] mt-0.5 truncate">
                    {preset.incidentType}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Intake Form */}
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label
                htmlFor="patient-label-input"
                className="block text-xs font-semibold text-[#14191F] mb-1.5"
              >
                Patient Tag / ID
              </label>
              <input
                id="patient-label-input"
                type="text"
                value={patientLabel}
                onChange={(e) => onPatientLabelChange(e.target.value)}
                placeholder="Auto (PT-ALPHA-01)"
                className="w-full min-h-[44px] rounded-xl bg-[#F6F4EE]/70 border border-[#D5CFC2] px-3 py-2 text-xs font-mono text-[#14191F] placeholder:text-[#7A8490] focus:bg-[#FFFFFF] focus:border-[#0E5A50]"
              />
            </div>
            <div className="sm:col-span-2 flex items-end">
              <div className="w-full min-h-[44px] text-xs text-[#525D69] bg-[#F6F4EE]/70 border border-[#E2DDD2] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span>Execution Route</span>
                <span className="font-mono text-[#0E5A50] font-semibold">
                  {effectivelyOnline ? 'Hybrid Cloud + Local Guard' : 'On-Device / Local Only'}
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="intake-textarea"
                className="block text-xs font-semibold text-[#14191F]"
              >
                Clinical Field Observations
              </label>
              {narrative.trim().length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    onNarrativeChange('');
                    setFormError(null);
                  }}
                  className="text-xs font-medium text-[#525D69] hover:text-[#14191F] cursor-pointer underline underline-offset-2"
                >
                  Clear notes
                </button>
              ) : null}
            </div>
            <textarea
              id="intake-textarea"
              data-testid="intake-textarea"
              rows={4}
              value={narrative}
              onChange={(e) => {
                setFormError(null);
                setChannel('text');
                onNarrativeChange(e.target.value);
              }}
              placeholder="Describe ambulatory status, spontaneous breathing, respiratory rate, radial pulse or capillary refill, and command response..."
              className="w-full rounded-xl bg-[#F6F4EE]/70 border border-[#D5CFC2] px-3.5 py-3 text-sm text-[#14191F] placeholder:text-[#7A8490] focus:bg-[#FFFFFF] focus:border-[#0E5A50] leading-relaxed"
            />
          </div>

          {/* 1-Tap RPM Vital Shortcuts */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider font-medium text-[#525D69]">
              1-Tap Vital Findings (RPM)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {RPM_SHORTCUTS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => appendShortcut(sc.snippet)}
                  className="min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#F6F4EE] border border-[#D5CFC2] text-xs font-medium text-[#14191F] hover:border-[#0E5A50] hover:text-[#0E5A50] transition-colors cursor-pointer text-left truncate"
                >
                  + {sc.label}
                </button>
              ))}
            </div>
          </div>

          {formError ? (
            <p role="alert" className="text-xs font-semibold text-[#B42318]">
              {formError}
            </p>
          ) : null}

          {/* Loading Stepper (State 2) */}
          {isBusy ? (
            <div
              data-testid="inference-loading-stepper"
              aria-live="polite"
              className="rounded-xl bg-[#EDF7F4] border border-[#0E5A50]/40 p-4 space-y-2 text-xs"
            >
              <div
                data-testid="loading-step-capability"
                className={`flex items-center gap-2 font-mono ${
                  loadingStep === 'capability' ? 'text-[#0E5A50] font-semibold' : 'text-[#0F6242]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  1. Pre-flight capability &amp; connectivity guard
                  {loadingStep !== 'capability' ? ' — verified' : '...'}
                </span>
              </div>
              <div
                data-testid="loading-step-inference"
                className={`flex items-center gap-2 font-mono ${
                  loadingStep === 'inference'
                    ? 'text-[#0E5A50] font-semibold'
                    : loadingStep === 'protocol'
                    ? 'text-[#0F6242]'
                    : 'text-[#6B7280]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  2. Extracting structured observations
                  {loadingStep === 'protocol'
                    ? ' — complete'
                    : loadingStep === 'inference'
                    ? '...'
                    : ''}
                </span>
              </div>
              <div
                data-testid="loading-step-protocol"
                className={`flex items-center gap-2 font-mono ${
                  loadingStep === 'protocol' ? 'text-[#0E5A50] font-semibold' : 'text-[#6B7280]'
                }`}
              >
                <span>
                  3. Evaluating START_ADULT_V1 deterministic protocol
                  {loadingStep === 'protocol' ? '...' : ''}
                </span>
              </div>
            </div>
          ) : null}

          <button
            type="submit"
            data-testid="intake-submit-btn"
            disabled={isBusy}
            className="w-full min-h-[48px] rounded-xl bg-[#0E5A50] hover:bg-[#0B4941] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{isBusy ? 'Processing Triage Assessment...' : 'Process Instant Triage'}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
