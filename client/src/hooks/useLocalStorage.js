import { useState, useCallback } from 'react';

/**
 * Custom Hook 2: useLocalStorage
 * Đồng bộ state của React với localStorage một cách an toàn.
 */
export const useLocalStorage = (storageKey, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw !== null ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback(
    (valueOrUpdater) => {
      setStoredValue((prev) => {
        const nextValue =
          typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater;
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(nextValue));
        } catch {
          // Bỏ qua lỗi quota trình duyệt nếu có
        }
        return nextValue;
      });
    },
    [storageKey]
  );

  return [storedValue, setValue];
};
