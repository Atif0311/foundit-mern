import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Inbox, Send, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';
import { StatusBadge, TypeBadge } from '../components/Badges';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';

export default function Claims() {
  const toast = useToast();
  const [tab, setTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [r, m] = await Promise.all([api.get('/claims/received'), api.get('/claims/my')]);
      setReceived(r.data.data);
      setMine(m.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const respond = async (claim, status) => {
    if (status === 'accepted' && !window.confirm('Accept this claim? Other pending claims on this item will be rejected.')) return;
    setBusyId(claim._id);
    try {
      await api.put(`/claims/${claim._id}`, { status });
      toast.success(`Claim ${status}`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = received.filter((c) => c.status === 'pending').length;
  const list = tab === 'received' ? received : mine;

  return (
    <>
      <PageHeader title="Claims" subtitle="Review claims on your found items and track the claims you made" />

      <div className="mb-6 inline-flex rounded-xl border border-slate-200 p-1 dark:border-white/10">
        <TabButton active={tab === 'received'} onClick={() => setTab('received')}>
          Received{pendingCount > 0 && <span className="ml-2 rounded-full bg-amber-500 px-1.5 text-xs text-white">{pendingCount}</span>}
        </TabButton>
        <TabButton active={tab === 'mine'} onClick={() => setTab('mine')}>My claims</TabButton>
      </div>

      {error ? (
        <ErrorMessage message={error} onRetry={load} />
      ) : loading ? (
        <Spinner label="Loading claims..." />
      ) : list.length === 0 ? (
        <EmptyState
          icon={tab === 'received' ? Inbox : Send}
          title={tab === 'received' ? 'No claims received yet' : "You haven't made any claims"}
          text={tab === 'received' ? 'When someone claims an item you found, it will show up here.' : 'Find your item in Browse and submit a claim.'}
          action={tab === 'mine' && <Link to="/" className="btn-primary">Browse items</Link>}
        />
      ) : (
        <div className="space-y-4">
          {list.map((c) => (
            <div key={c._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {c.item && <TypeBadge type={c.item.type} />}
                    <StatusBadge status={c.status} />
                  </div>
                  {c.item ? (
                    <Link to={`/items/${c.item._id}`} className="mt-2 block font-semibold text-slate-900 hover:text-violet-600 dark:text-white">
                      {c.item.title}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-slate-500">Item removed</p>
                  )}
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {tab === 'received' ? `From ${c.claimant?.name}` : `Finder: ${c.owner?.name}`} · {formatDate(c.createdAt)}
                  </p>
                </div>
                {tab === 'received' && c.status === 'pending' && (
                  <div className="flex gap-2">
                    <button disabled={busyId === c._id} onClick={() => respond(c, 'accepted')} className="btn-primary">
                      <Check className="h-4 w-4" /> Accept
                    </button>
                    <button disabled={busyId === c._id} onClick={() => respond(c, 'rejected')} className="btn-secondary">
                      <X className="h-4 w-4" /> Reject
                    </button>
                  </div>
                )}
              </div>
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-ink-900 dark:text-slate-300">{c.message}</p>
              {tab === 'received' && c.status === 'accepted' && c.claimant?.email && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                  Contact the claimant: <a className="font-medium text-violet-600 dark:text-violet-300" href={`mailto:${c.claimant.email}`}>{c.claimant.email}</a>
                </p>
              )}
              {tab === 'mine' && c.status === 'accepted' && c.owner?.email && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                  Accepted! Contact the finder: <a className="font-medium text-violet-600 dark:text-violet-300" href={`mailto:${c.owner.email}`}>{c.owner.email}</a>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
        active ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
      }`}
    >
      {children}
    </button>
  );
}
