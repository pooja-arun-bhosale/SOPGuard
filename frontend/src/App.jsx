import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import AuditDetail from './pages/AuditDetail';
import AuditHistory from './pages/AuditHistory';
import Dashboard from './pages/Dashboard';
import NewAudit from './pages/NewAudit';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import SopLibrary from './pages/SopLibrary';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="new-audit" element={<NewAudit />} />
        <Route path="history" element={<AuditHistory />} />
        <Route path="history/:auditId" element={<AuditDetail />} />
        <Route path="sop-library" element={<SopLibrary />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
