import { CheckCircle2, Search } from 'lucide-react';
import { controlClass, primaryButtonClass } from '../constants';

export function Panel({ className = '', children }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white shadow-xs ${className}`}>
      {children}
    </section>
  );
}

export function PanelHeader({ title, description }) {
  return (
    <div className="border-b border-slate-100 px-6 py-4">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {description ? <p className="mt-1 text-[13px] text-slate-500">{description}</p> : null}
    </div>
  );
}

export function Field({ label, hint, error, className = '', children }) {
  return (
    <label className={`block text-sm font-medium text-slate-700 ${className}`}>
      <span>
        {label}
        {hint ? <span className="font-normal text-slate-400"> {hint}</span> : null}
      </span>
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p> : null}
    </label>
  );
}

export function TextInput({ className = '', ...props }) {
  return <input className={`${controlClass} ${className}`} {...props} />;
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`${controlClass} ${className}`} {...props}>
      {children}
    </select>
  );
}

export function SearchField({ label = 'Search', ...props }) {
  return (
    <Field label={label} className="relative">
      <Search size={16} className="pointer-events-none absolute bottom-2.5 left-3 text-slate-400" />
      <TextInput className="pl-9!" {...props} />
    </Field>
  );
}

export function FilterBar({ children }) {
  return (
    <Panel className="mb-5 grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-4">{children}</Panel>
  );
}

export function PrimaryButton({ className = '', children, ...props }) {
  return (
    <button className={`${primaryButtonClass} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Notice({ children }) {
  return (
    <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700">
      <CheckCircle2 size={16} className="shrink-0" />
      {children}
    </p>
  );
}

export function SectionTitle({ children }) {
  return <h2 className="mb-3 text-sm font-semibold text-slate-900">{children}</h2>;
}
