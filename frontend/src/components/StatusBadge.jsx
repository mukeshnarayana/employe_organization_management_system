const BADGE_STYLES = {
  Active: 'bg-emerald-100 text-emerald-800',
  Inactive: 'bg-slate-200 text-slate-700',
  Planning: 'bg-sky-100 text-sky-800',
  'On Hold': 'bg-amber-100 text-amber-800',
  Completed: 'bg-indigo-100 text-indigo-800',
  Cancelled: 'bg-rose-100 text-rose-800',
  Low: 'bg-slate-100 text-slate-700',
  Medium: 'bg-amber-100 text-amber-800',
  High: 'bg-rose-100 text-rose-800',
};

export default function StatusBadge({ value }) {
  const style = BADGE_STYLES[value] || 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${style}`}>
      {value}
    </span>
  );
}
