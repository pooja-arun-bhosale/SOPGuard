import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import { Field, Notice, Panel, PanelHeader, PrimaryButton, TextInput } from '../components/ui';
import { QC_ROLE } from '../constants';
import { useAppData } from '../context/AppContext';
import { updateProfile } from '../api/profile';

export default function Settings() {
  const { administrator, organization, updateAdministrator, updateOrganization } = useAppData();

  const [admin, setAdmin] = useState(administrator ?? { name: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [adminStatus, setAdminStatus] = useState(null);

  const saveAdmin = async (e) => {
    e.preventDefault();
    setSaving(true);
    setAdminStatus(null);
    try {
      const saved = await updateProfile({ name: admin.name.trim(), email: admin.email.trim() });
      updateAdministrator(saved);
      setAdminStatus('saved');
    } catch (err) {
      setAdminStatus(err);
    } finally {
      setSaving(false);
    }
  };

  const [org, setOrg] = useState(organization);
  const [orgSaved, setOrgSaved] = useState(false);

  const saveOrg = (e) => {
    e.preventDefault();
    if (!org.name.trim()) return;
    updateOrganization(org);
    setOrgSaved(true);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage the administrator profile and organization details for this SOPGuard workspace."
      />

      <form key={administrator?.email ?? 'profile'} onSubmit={saveAdmin} className="mb-6">
        <Panel>
          <PanelHeader
            title="Administrator profile"
            description="Shown across the workspace as the QC reviewer. Saved to the database."
          />
          <div className="space-y-4 px-6 py-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <TextInput
                  value={admin.name}
                  onChange={(e) => setAdmin({ ...admin, name: e.target.value })}
                  required
                  disabled={saving}
                />
              </Field>
              <Field label="Role">
                <TextInput className="bg-slate-50!" value={QC_ROLE} readOnly />
              </Field>
            </div>
            <Field label="Email">
              <TextInput
                type="email"
                value={admin.email}
                onChange={(e) => setAdmin({ ...admin, email: e.target.value })}
                required
                disabled={saving}
              />
            </Field>
            {adminStatus === 'saved' && <Notice>Profile saved.</Notice>}
            {adminStatus instanceof Error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {adminStatus.message}
              </p>
            )}
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <PrimaryButton type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save profile'}
              </PrimaryButton>
            </div>
          </div>
        </Panel>
      </form>

      <form onSubmit={saveOrg}>
        <Panel>
          <PanelHeader title="Organization information" description="Applies to audit reports and exports." />
          <div className="space-y-4 px-6 py-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Organization name">
                <TextInput value={org.name} onChange={(e) => setOrg({ ...org, name: e.target.value })} required />
              </Field>
              <Field label="Industry">
                <TextInput value={org.industry} onChange={(e) => setOrg({ ...org, industry: e.target.value })} />
              </Field>
            </div>
            <Field label="Legal name">
              <TextInput value={org.legalName} onChange={(e) => setOrg({ ...org, legalName: e.target.value })} />
            </Field>
            <Field label="Address">
              <TextInput value={org.address} onChange={(e) => setOrg({ ...org, address: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Timezone">
                <TextInput value={org.timezone} onChange={(e) => setOrg({ ...org, timezone: e.target.value })} />
              </Field>
              <Field label="Website">
                <TextInput value={org.website} onChange={(e) => setOrg({ ...org, website: e.target.value })} />
              </Field>
            </div>
            {orgSaved && <Notice>Organization saved.</Notice>}
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <PrimaryButton type="submit">Save organization</PrimaryButton>
            </div>
          </div>
        </Panel>
      </form>
    </div>
  );
}
