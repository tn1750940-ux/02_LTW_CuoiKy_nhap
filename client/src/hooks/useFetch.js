import { useState, useEffect, useCallback } from 'react';

/**
 * Custom Hook 3: useFetch
 * Tải dữ liệu bất đồng bộ từ hàm gọi API với trạng thái loading, error, refetch
 * và cờ isMounted chống cập nhật state sau khi component đã unmount.
 */
export const useFetch = (asyncFetcher, dependencies = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    (async () => {
      try {
        const result = await asyncFetcher();
        if (isMounted) {
          setData(result);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Không thể tải dữ liệu');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, reloadTick]);

  return { data, loading, error, refetch, setData };
};
