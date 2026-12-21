import React from 'react';

export interface ToastMessage {
  id: string;
  text: string;
  type?: 'info' | 'success' | 'warn';
}

interface ToastProps {
  toasts: ToastMessage[];
}

export const Toast: React.FC<ToastProps> = ({ toasts }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-14 left-0 right-0 z-50 flex flex-col items-center pointer-events-none gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-slate-900/90 border border-slate-700 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-4 duration-200 pointer-events-auto"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
};
