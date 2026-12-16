import { toast } from '@cognite/aura/components/sonner-toast';
import { createContext, useContext } from 'react';

export type NoticeToast = {
  showInfo: (message: string) => void;
  showError: (message: string) => void;
};

const noticeToast: NoticeToast = {
  showInfo: (message) => {
    toast.info(message);
  },
  showError: (message) => {
    toast.error(message);
  },
};

export const NoticeToastContext = createContext<NoticeToast>(noticeToast);

export function useNoticeToast(): NoticeToast {
  return useContext(NoticeToastContext);
}
