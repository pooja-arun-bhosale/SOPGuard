import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  audits as initialAudits,
  clients,
  employees,
  organization as initialOrganization,
  sopDocuments as initialSops,
  workCategories,
  administrator as fallbackAdmin,
} from '../data/mockData';
import { nextAuditId, nextSopId, todayIso } from '../utils/formatters';
import { enrichAudit } from '../utils/lookups';
import { getProfile } from '../api/profile';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [audits, setAudits] = useState(initialAudits);
  const [sopDocuments, setSopDocuments] = useState(initialSops);
  const [organization, setOrganization] = useState(initialOrganization);
  const [administrator, setAdministrator] = useState(fallbackAdmin);

  useEffect(() => {
    getProfile()
      .then(({ name, email, title }) => setAdministrator({ name, email, title }))
      .catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      clients,
      employees,
      workCategories,
      audits,
      sopDocuments,
      administrator,
      organization,
      updateAdministrator: setAdministrator,
      updateOrganization: setOrganization,
      addAudit: (payload) => {
        const audit = {
          id: nextAuditId(audits),
          date: todayIso(),
          score: null,
          status: 'Pending Review',
          reviewer: administrator.name,
          summary: 'Submitted for QC review against the assigned client SOP.',
          ...payload,
        };
        setAudits((prev) => [audit, ...prev]);
        return audit;
      },
      addSop: (payload) => {
        const doc = {
          id: nextSopId(sopDocuments),
          uploadedOn: todayIso(),
          status: 'Active',
          ...payload,
        };
        setSopDocuments((prev) => [doc, ...prev]);
        return doc;
      },
      updateSopStatus: (id, status) =>
        setSopDocuments((prev) =>
          prev.map((doc) => (doc.id === id ? { ...doc, status } : doc)),
        ),
    }),
    [administrator, audits, organization, sopDocuments],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppData must be used within AppProvider');
  return ctx;
}

export function useEnrichedAudits() {
  const { audits, clients, employees } = useAppData();
  return useMemo(
    () => audits.map((audit) => enrichAudit(audit, clients, employees)),
    [audits, clients, employees],
  );
}
