import React, { useState } from 'react';
import { UserSettings } from '../services/storage';
import { CONFIG } from '../config';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: UserSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: keyof UserSettings) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  return (
    <div
      data-testid="settings-modal"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200"
    >
      <div className="w-full max-w-sm glass-card p-6 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
          <h2 className="text-xl font-extrabold tracking-tight text-white">SETTINGS</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-slate-300 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Toggles */}
        <div className="flex flex-col gap-3 mb-6">
          {/* Sound */}
          <div className="flex items-center justify-between py-1">
            <span className="text-sm font-semibold text-slate-200">Sound Effects</span>
            <button
              onClick={() => toggle('sound')}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                settings.sound ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.sound ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Music */}
          <div className="flex items-center justify-between py-1">
            <span className="text-sm font-semibold text-slate-200">Ambient Music</span>
            <button
              onClick={() => toggle('music')}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                settings.music ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.music ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Haptics */}
          <div className="flex items-center justify-between py-1">
            <span className="text-sm font-semibold text-slate-200">Haptic Vibration</span>
            <button
              onClick={() => toggle('haptics')}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                settings.haptics ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.haptics ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Color-Blind */}
          <div className="flex items-center justify-between py-1">
            <div>
              <div className="text-sm font-semibold text-slate-200">Color-Blind Mode</div>
              <div className="text-[11px] text-slate-400">Renders high-contrast symbols</div>
            </div>
            <button
              onClick={() => toggle('colorBlind')}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                settings.colorBlind ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.colorBlind ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Links & Danger zone */}
        <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
          <a
            href={CONFIG.PRIVACY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-center text-slate-400 hover:text-white py-1.5 transition-colors"
          >
            Privacy Policy
          </a>

          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="text-xs text-red-400 hover:text-red-300 py-1.5 transition-colors"
            >
              Reset All Progress
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2 py-1">
              <span className="text-xs text-red-400 font-bold">Are you sure?</span>
              <button
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                  onClose();
                }}
                className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded"
              >
                Yes, Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="bg-slate-700 text-slate-300 text-xs px-2 py-1 rounded"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="text-center text-[10px] text-slate-500 mt-4 font-mono">
          {CONFIG.GAME_NAME} · v{CONFIG.VERSION} · By {CONFIG.DEVELOPER_NAME}
        </div>
      </div>
    </div>
  );
};
