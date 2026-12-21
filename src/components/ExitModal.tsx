import React from 'react';

interface ExitModalProps {
  onConfirmExit: () => void;
  onCancel: () => void;
}

export const ExitModal: React.FC<ExitModalProps> = ({ onConfirmExit, onCancel }) => {
  return (
    <div
      data-testid="exit-confirm-modal"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200"
    >
      <div className="w-full max-w-xs glass-card p-6 flex flex-col items-center text-center">
        <h2 className="text-xl font-black text-white mb-2">EXIT GAME?</h2>
        <p className="text-xs text-slate-300 mb-6">
          Are you sure you want to close Color Sort Mania?
        </p>

        <div className="w-full flex gap-3">
          <button
            onClick={onCancel}
            className="btn-secondary-3d flex-1 h-11 rounded-full text-xs font-bold"
          >
            Stay
          </button>
          <button
            onClick={onConfirmExit}
            className="btn-primary-3d flex-1 h-11 rounded-full text-xs font-bold"
          >
            Yes, Exit
          </button>
        </div>
      </div>
    </div>
  );
};
