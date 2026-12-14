import { useEffect, useState } from 'react';
import { getAudits } from '../api/audits';

export function useAudits() {
  const [audits, setAudits]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    getAudits()
      .then(setAudits)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { audits, loading, error };
}
