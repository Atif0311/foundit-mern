import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Compass, FileText, Pencil, Plus, SearchX, Trash2, Eye } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, timeAgo } from '../utils/format';
import { StatusBadge, TypeBadge } from '../components/Badges';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [received, setReceived] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [i, r, m] = await Promise.all([
        api.get('/items', { params: { reportedBy: user.id, limit: 50 } }),
        api.get('/claims/received'),
        api.get('/claims/my'),
      ]);
      setItems(i.data.data);
      setReceived(r.data.data);
      setMine(m.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(
    () => ({
      total: items.length,
      lost: items.filter((i) => i.type === 'lost').length,
      found: items.filter((i) => i.type === 'found').length,
      pending: received.filter((c) => c.status === 'pending').length,
    }),
    [items, received]
  );

  // Merge reports and claim events into one timeline, newest first.
  const activity = useMemo(() => {
    const events = [
      ...items.map((i) => ({ id: `i${i._id}`, at: i.createdAt, text: `You reported a ${i.type} item: ${i.title}`, to: `/items/${i._id}` })),
      ...received.map((c) => ({ id: `r${c._id}`, at: c.createdAt, text: `${c.claimant?.name || 'Someone'} claimed "${c.item?.title || 'an item'}"`, to: '/claims' })),
      ...mine.map((c) => ({ id: `m${c._id}`, at: c.updatedAt, text: `Your claim on "${c.item?.title || 'an item'}" is ${c.status}`, to: '/claims' })),
    ];
    return events.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6);
  }, [items, received, mine]);

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.title}"? Any claims on it will be removed too.`)) return;
    try {
      await api.delete(`/items/${item._id}`);
      toast.success('Report deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Spinner label="Loading your dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  const cards = [
    { label: 'Total reports', value: stats.total, icon: FileText },
    { label: 'Lost reports', value: stats.lost, icon: SearchX },
    { label: 'Found reports', value: stats.found, icon: Compass },
    { label: 'Pending claims', value: stats.pending, icon: Clock },
  ];

  return (
    <>
      <PageHeader
        title={`Hi, ${user.name.split(' ')[0]}`}
        subtitle="Here's what's happening with your reports"
        action={
          <div className="flex gap-2">
            <Link to="/report/lost" className="btn-secondary"><Plus className="h-4 w-4" /> Lost</Link>
            <Link to="/report/found" className="btn-primary"><Plus className="h-4 w-4" /> Found</Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
              <Icon className="h-4 w-4 text-violet-500" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">My reports</h2>
          {items.length === 0 ? (
            <EmptyState icon={FileText} title="No reports yet" text="Report something you lost or found to get started." action={<Link to="/report/lost" className="btn-primary">Report an item</Link>} />
          ) : (
            <div className="card divide-y divide-slate-100 dark:divide-white/10">
              {items.map((item) => (
                <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <TypeBadge type={item.type} />
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1.5 truncate font-medium text-slate-900 dark:text-white">{item.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.category} · {formatDate(item.date)}</p>
                  </div>
                  <div className="flex gap-1">
                    <Link to={`/items/${item._id}`} aria-label="View" title="View" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"><Eye className="h-4 w-4" /></Link>
                    <Link to={`/items/${item._id}/edit`} aria-label="Edit" title="Edit" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"><Pencil className="h-4 w-4" /></Link>
                    <button onClick={() => remove(item)} aria-label="Delete" title="Delete" className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Recent activity</h2>
          {activity.length === 0 ? (
            <div className="card p-5 text-sm text-slate-500 dark:text-slate-400">Nothing yet.</div>
          ) : (
            <ul className="card divide-y divide-slate-100 dark:divide-white/10">
              {activity.map((a) => (
                <li key={a.id}>
                  <Link to={a.to} className="block p-4 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
                    <p className="text-slate-700 dark:text-slate-200">{a.text}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{timeAgo(a.at)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
