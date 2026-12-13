import { createContext, useContext, useMemo, useState } from 'react';
import {
  administrator as initialAdmin,
  audits as initialAudits,
  clients,
  employees,
  organization as initialOrganization,
  sopDocuments as initialSops,
  workCategories,
} from '../data/mockData';
import { nextAuditId, nextSopId, todayIso } from '../utils/formatters';
import { enrichAudit } from '../utils/lookups';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [audits, setAudits] = useState(initialAudits);
  const [sopDocuments, setSopDocuments] = useState(initialSops);
  const [administrator, setAdministrator] = useState(initialAdmin);
  const [organization, setOrganization] = useState(initialOrganization);

  const value = useMemo(
    () => ({
      clients,
      employees,
      workCategories,
      audits,
      sopDocuments,
      administrator,
      organization,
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
        setAudits((current) => [audit, ...current]);
        return audit;
      },
      addSop: (payload) => {
        const document = {
          id: nextSopId(sopDocuments),
          uploadedOn: todayIso(),
          status: 'Active',
          ...payload,
        };
        setSopDocuments((current) => [document, ...current]);
        return document;
      },
      updateSopStatus: (id, status) => {
        setSopDocuments((current) =>
          current.map((doc) => (doc.id === id ? { ...doc, status } : doc)),
        );
      },
      updateAdministrator: setAdministrator,
      updateOrganization: setOrganization,
    }),
    [administrator, audits, organization, sopDocuments],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppData must be used within AppProvider');
  }
  return context;
}

export function useEnrichedAudits() {
  const { audits, clients, employees } = useAppData();
  return useMemo(
    () => audits.map((audit) => enrichAudit(audit, clients, employees)),
    [audits, clients, employees],
  );
}
