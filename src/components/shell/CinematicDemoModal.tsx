import React from 'react';
import { X, Download, Play } from 'lucide-react';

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
                Lifeline Hybrid · Cinematic Hackathon Demo (81s)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Human voiceover narration, ducked ambient score, and real-time product footage.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/demo/lifeline_hybrid_cinematic_demo.mp4"
              download="lifeline_hybrid_cinematic_demo.mp4"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E5A50] hover:bg-[#0B4941] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download MP4</span>
            </a>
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

        {/* Video Player Body */}
        <div className="relative bg-black aspect-video flex items-center justify-center">
          <video
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain"
            src="/demo/lifeline_hybrid_cinematic_demo.mp4"
            poster="/video_overlays/title_scene_1.png"
          >
            Your browser does not support the video tag.
          </video>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-[#080E10] border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
          <span>#BuildHybridAI 2026 · Web & Chrome Track · Apache 2.0</span>
          <span className="font-mono text-[#2DD4BF]">1080p · 30 FPS · Stereo Audio</span>
        </div>
      </div>
    </div>
  );
};
