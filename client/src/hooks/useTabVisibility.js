import { useEffect } from 'react';

/**
 * Custom Hook 5: useTabVisibility
 * Lắng nghe sự kiện `visibilitychange` để phát hiện thí sinh chuyển sang tab/cửa sổ khác.
 * Tích hợp cleanup gỡ bỏ sự kiện khi thoát khỏi phòng thi.
 */
export const useTabVisibility = ({ enabled = true, onTabHidden }) => {
  useEffect(() => {
    if (!enabled) return undefined;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        onTabHidden?.();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, onTabHidden]);
};
