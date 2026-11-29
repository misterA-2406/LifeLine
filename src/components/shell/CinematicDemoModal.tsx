import React from 'react';
import { X, ExternalLink, Play, Film } from 'lucide-react';
import { YOUTUBE_DEMO_URL, IS_YOUTUBE_PUBLISHED } from '../../config/submission';

interface CinematicDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CinematicDemoModal: React.FC<CinematicDemoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lifeline Hybrid Cinematic Demo"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
    >
      <div className="relative w-full max-w-5xl bg-[#0F171A] border border-[#2DD4BF]/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#080E10]">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-[#DC2626] animate-pulse" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide uppercase font-mono">
                Lifeline Hybrid · Field Triage Demo
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Demonstrating on-device Gemini Nano, Firebase AI Logic, deterministic START protocol, and offline IndexedDB sync.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {IS_YOUTUBE_PUBLISHED ? (
              <a
                href={YOUTUBE_DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#CC0000] hover:bg-[#AA0000] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Watch on YouTube</span>
              </a>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Video Player Body / YouTube Embed */}
        <div className="relative bg-black aspect-video flex items-center justify-center">
          {IS_YOUTUBE_PUBLISHED ? (
            <iframe
              className="w-full h-full border-0"
              src={YOUTUBE_DEMO_URL.replace('watch?v=', 'embed/')}
              title="Lifeline Hybrid Video Demo"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="text-center p-8 space-y-4 max-w-md">
              <div className="w-16 h-16 rounded-2xl bg-[#0E5A50]/30 border border-[#2DD4BF]/40 flex items-center justify-center mx-auto text-[#2DD4BF]">
                <Film className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">Cinematic Demo Video</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  The official video demo is being recorded and uploaded for hackathon judges.
                  Please see <code className="text-[#2DD4BF] font-mono">docs/DEMO_SCRIPT.md</code> for the full shot-by-shot sequence.
                </p>
              </div>
              <div className="text-[11px] font-mono text-[#64748B] bg-white/5 p-2.5 rounded-lg border border-white/10">
                YouTube Link: <span className="text-[#F59E0B] font-semibold">{YOUTUBE_DEMO_URL}</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-[#080E10] border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
          <span>#BuildHybridAI 2026 · Web &amp; Chrome Track · Apache 2.0</span>
          <span className="font-mono text-[#2DD4BF]">Lifeline Hybrid · Emergency EMS Field Triage</span>
        </div>
      </div>
    </div>
  );
};
