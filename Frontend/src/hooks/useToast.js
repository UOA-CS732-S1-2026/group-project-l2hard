import { useContext } from 'react';
import { ToastContext } from '../component/ui/toastContext.js';

export const useToast = () => {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }

  return context;
};
