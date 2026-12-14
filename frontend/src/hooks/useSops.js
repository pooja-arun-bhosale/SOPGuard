import { useCallback, useEffect, useState } from 'react';
import { getSops, uploadSop } from '../api/sops';

export function useSops() {
  const [sops, setSops]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    getSops()
      .then(setSops)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const upload = useCallback(async (payload) => {
    const doc = await uploadSop(payload);
    setSops((prev) => [doc, ...prev]);
    return doc;
  }, []);

  return { sops, loading, error, upload };
}
