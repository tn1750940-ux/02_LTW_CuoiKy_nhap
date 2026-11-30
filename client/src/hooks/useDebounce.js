import { useState, useEffect } from 'react';

/**
 * Custom Hook 1: useDebounce
 * Trì hoãn cập nhật giá trị tìm kiếm để tránh bắn API liên tục ở mỗi phím gõ.
 * Có hàm cleanup clearTimeout rõ ràng khi giá trị đổi hoặc component unmount.
 */
export const useDebounce = (value, delayMs = 350) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timerId);
  }, [value, delayMs]);

  return debouncedValue;
};
