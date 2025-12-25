
import React, { useState, useEffect } from 'react';
import { X, ChevronRight, Sparkles, MousePointer2, Mic2, Infinity as InfinityIcon } from 'lucide-react';

interface Step {
  targetId: string;
  title: string;
  content: string;
  icon: React.ReactNode;
}

const STEPS: Step[] = [
  {
    targetId: 'prompt-bar',
    title: 'The Magic Prompt',
    content: 'Type something like "Cyberpunk Beat, 120bpm" here and hit Enter. Our Neural Engine will generate the structure for you.',
    icon: <Sparkles className="text-[#00F0FF]" size={20} />
  },
  {
    targetId: 'session-grid',
    title: 'Launch Your Clips',
    content: 'Once generated, click these slots to start the music. Everything is automatically quantized to stay perfectly in sync.',
    icon: <MousePointer2 className="text-[#FF9500]" size={20} />
  },
  {
    targetId: 'auto-filler',
    title: 'Zero-Gap Transitions',
    content: 'Activate Auto-Fill to keep the groove going with AI-generated transitions while the main engine renders your next segment.',
    icon: <InfinityIcon className="text-[#00FF41]" size={20} />
  },
  {
    targetId: 'voice-clone',
    title: 'Pro Voice Cloning',
    content: 'Record your voice here. Our built-in ACE Studio bridge clones your timbre into a professional studio-quality performance.',
    icon: <Mic2 className="text-[#A05EFF]" size={20} />
  }
];

interface OnboardingProps {
  onComplete: () => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [style, setStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    const step = STEPS[currentStep];
    const element = document.getElementById(step.targetId);
    if (element) {
      const rect = element.getBoundingClientRect();
      setStyle({
        top: rect.bottom + 10,
        left: Math.min(rect.left, window.innerWidth - 320),
        opacity: 1
      });
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentStep]);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-[200] pointer-events-none overflow-hidden">
      {/* Spotlight Effect Overlay */}
      <div className="absolute inset-0 bg-black/60 transition-opacity duration-500" />
      
      <div 
        className="absolute w-80 bg-[#2b2b2b] border border-[#444] rounded-xl shadow-2xl p-5 pointer-events-auto transition-all duration-500 transform scale-100"
        style={style}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-black/40 rounded-lg">
              {STEPS[currentStep].icon}
            </div>
            <div>
              <h3 className="text-sm font-black uppercase text-white tracking-widest leading-none">
                {STEPS[currentStep].title}
              </h3>
              <p className="text-[10px] text-white/40 mt-1 font-bold">Step {currentStep + 1} of {STEPS.length}</p>
            </div>
          </div>
          <button onClick={onComplete} className="text-[#666] hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <p className="text-[11px] text-white/70 leading-relaxed mb-6">
          {STEPS[currentStep].content}
        </p>

        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {STEPS.map((_, i) => (
              <div key={i} className={`h-1 w-4 rounded-full transition-all ${i === currentStep ? 'bg-[#00F0FF]' : 'bg-white/10'}`} />
            ))}
          </div>
          <button 
            onClick={handleNext}
            className="flex items-center gap-2 bg-[#00F0FF] text-black px-4 py-2 rounded-lg text-[10px] font-black uppercase hover:scale-105 transition-all shadow-lg shadow-[#00F0FF]/20"
          >
            {currentStep === STEPS.length - 1 ? 'Start Producing' : 'Next Tip'}
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
