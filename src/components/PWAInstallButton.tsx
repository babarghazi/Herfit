import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (variant === 'card') {
    return (
      <>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-display font-semibold text-sm text-slate-900">Install HerFit AI on Phone</h4>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Add to your home screen for full-screen mobile app mode and offline access.
              </p>
            </div>
          </div>
          {isInstallable ? (
            <button
              onClick={install}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Install App
            </button>
          ) : (
            <button
              onClick={() => setShowGuide(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              How to Install
            </button>
          )}
        </div>
        {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="min-h-[40px] flex items-center gap-1.5 rounded-xl border border-teal-700/20 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowGuide(true)}
          className="min-h-[40px] flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Add to Home
        </button>
        {showGuide && <InstallGuideModal isIOS={true} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  return null;
};

const InstallGuideModal: React.FC<{ isIOS: boolean; onClose: () => void }> = ({ isIOS, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
    <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl border border-slate-100">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-bold text-base text-slate-900">
          {isIOS ? 'Install on iPhone / iPad' : 'Install on Android / Chrome'}
        </h3>
        <button
          onClick={onClose}
          aria-label="Close install guide"
          className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {isIOS ? (
        <ol className="text-sm text-slate-600 space-y-2 leading-relaxed">
          <li>1. Open this app in Safari and tap the <strong>Share</strong> icon in the toolbar.</li>
          <li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>
          <li>3. Tap <strong>Add</strong> to launch HerFit AI like a native app.</li>
        </ol>
      ) : (
        <ol className="text-sm text-slate-600 space-y-2 leading-relaxed">
          <li>1. Tap the browser menu (three dots) in Chrome on Android.</li>
          <li>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
          <li>3. Confirm to install HerFit AI as a standalone mobile app.</li>
        </ol>
      )}
      <button
        onClick={onClose}
        className="mt-5 w-full min-h-[44px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors"
      >
        Got it
      </button>
    </div>
  </div>
);
