import { useState, useEffect, useRef } from 'react';

/**
 * Custom Hook 4: useCountdown
 * Đếm ngược thời gian làm bài dựa trên mốc `expiresAt` lưu tại Server (F5 không reset giờ).
 * Bù độ lệch đồng hồ máy trạm bằng `clockOffsetMs` và gọi `onExpire` đúng 1 lần khi chạm 00:00.
 */
export const useCountdown = ({ expiresAt, clockOffsetMs = 0, enabled = true, onExpire }) => {
  const expiredTriggeredRef = useRef(false);
  const onExpireCallbackRef = useRef(onExpire);
  onExpireCallbackRef.current = onExpire;

  const computeRemainingSeconds = () => {
    if (!expiresAt) return 0;
    const syncedServerNow = Date.now() + clockOffsetMs;
    const diffMs = new Date(expiresAt).getTime() - syncedServerNow;
    return Math.max(0, Math.ceil(diffMs / 1000));
  };

  const [remainingSeconds, setRemainingSeconds] = useState(computeRemainingSeconds);

  useEffect(() => {
    expiredTriggeredRef.current = false;
    if (!enabled || !expiresAt) return undefined;

    const tick = () => {
      const nextSeconds = computeRemainingSeconds();
      setRemainingSeconds(nextSeconds);

      if (nextSeconds <= 0 && !expiredTriggeredRef.current) {
        expiredTriggeredRef.current = true;
        onExpireCallbackRef.current?.();
      }
    };

    tick();
    const intervalId = setInterval(tick, 1000);

    // Cleanup dọn dẹp bộ đếm khi rời trang hoặc unmount
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt, clockOffsetMs, enabled]);

  return remainingSeconds;
};
