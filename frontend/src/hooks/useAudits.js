import { useCallback, useEffect, useRef, useState } from 'react';
import { getAudits } from '../api/audits';

const POLL_INTERVAL_MS = 4000;

// Defined outside the hook so it is never recreated on re-render
const hasPending = (list) => list.some((a) => a.status === 'Pending Review');

export function useAudits() {
  const [audits, setAudits]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const timerRef              = useRef(null);

  const fetchAudits = useCallback((quiet = false) => {
    if (!quiet) setLoading(true);
    getAudits()
      .then((data) => {
        setAudits(data);
        setError(null);
        if (hasPending(data)) {
          timerRef.current = setTimeout(() => fetchAudits(true), POLL_INTERVAL_MS);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => { if (!quiet) setLoading(false); });
  }, []);

  useEffect(() => {
    fetchAudits();
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [fetchAudits]);

  return { audits, loading, error };
}
