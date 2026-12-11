const TYPE = {
  lost: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  found: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

const STATUS = {
  active: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  claimed: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  resolved: 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
};

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const TypeBadge = ({ type }) => <span className={`badge ${TYPE[type]}`}>{cap(type)}</span>;
export const StatusBadge = ({ status }) => <span className={`badge ${STATUS[status]}`}>{cap(status)}</span>;
