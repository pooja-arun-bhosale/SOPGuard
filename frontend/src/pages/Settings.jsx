import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import {
  Field,
  Notice,
  Panel,
  PanelHeader,
  PrimaryButton,
  TextInput,
} from '../components/ui';
import { QC_ROLE } from '../constants';
import { useAppData } from '../context/AppContext';

export default function Settings() {
  const { administrator, organization, updateAdministrator, updateOrganization } = useAppData();
  const [admin, setAdmin] = useState(administrator);
  const [org, setOrg] = useState(organization);
  const [saved, setSaved] = useState('');

  const saveAdmin = (event) => {
    event.preventDefault();
    if (!admin.name.trim() || !admin.email.trim()) return;
    updateAdministrator({ ...admin, title: QC_ROLE });
    setSaved('profile');
  };

  const saveOrg = (event) => {
    event.preventDefault();
    if (!org.name.trim()) return;
    updateOrganization(org);
    setSaved('organization');
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage the administrator profile and organization details for this SOPGuard workspace."
      />

      <form onSubmit={saveAdmin} className="mb-6">
        <Panel>
          <PanelHeader title="Administrator profile" description="Shown across the workspace as the QC reviewer." />
          <div className="space-y-4 px-6 py-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <TextInput
                  value={admin.name}
                  onChange={(event) => setAdmin({ ...admin, name: event.target.value })}
                  required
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
                onChange={(event) => setAdmin({ ...admin, email: event.target.value })}
                required
              />
            </Field>
            {saved === 'profile' ? <Notice>Profile saved.</Notice> : null}
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <PrimaryButton type="submit">Save profile</PrimaryButton>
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
                <TextInput
                  value={org.name}
                  onChange={(event) => setOrg({ ...org, name: event.target.value })}
                  required
                />
              </Field>
              <Field label="Industry">
                <TextInput
                  value={org.industry}
                  onChange={(event) => setOrg({ ...org, industry: event.target.value })}
                />
              </Field>
            </div>
            <Field label="Legal name">
              <TextInput
                value={org.legalName}
                onChange={(event) => setOrg({ ...org, legalName: event.target.value })}
              />
            </Field>
            <Field label="Address">
              <TextInput
                value={org.address}
                onChange={(event) => setOrg({ ...org, address: event.target.value })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Timezone">
                <TextInput
                  value={org.timezone}
                  onChange={(event) => setOrg({ ...org, timezone: event.target.value })}
                />
              </Field>
              <Field label="Website">
                <TextInput
                  value={org.website}
                  onChange={(event) => setOrg({ ...org, website: event.target.value })}
                />
              </Field>
            </div>
            {saved === 'organization' ? <Notice>Organization saved.</Notice> : null}
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <PrimaryButton type="submit">Save organization</PrimaryButton>
            </div>
          </div>
        </Panel>
      </form>
    </div>
  );
}
