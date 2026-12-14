import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { workCategories, organization as initialOrganization } from '../data/mockData';
import { getProfile } from '../api/profile';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [organization, setOrganization]   = useState(initialOrganization);
  const [administrator, setAdministrator] = useState(null);

  useEffect(() => {
    getProfile()
      .then(({ name, email, title }) => setAdministrator({ name, email, title }))
      .catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      workCategories,
      administrator,
      organization,
      updateAdministrator: setAdministrator,
      updateOrganization:  setOrganization,
    }),
    [administrator, organization],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppData must be used within AppProvider');
  return ctx;
}
