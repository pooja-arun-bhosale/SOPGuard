import { useEffect, useState } from 'react';
import { getEmployees } from '../api/employees';

export function useEmployees(clientId) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);

  useEffect(() => {
    if (!clientId) {
      setEmployees([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    getEmployees(clientId)
      .then((data)  => { if (active) setEmployees(data); })
      .catch((err)  => { if (active) setError(err.message); })
      .finally(()   => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [clientId]);

  return { employees, loading, error };
}
