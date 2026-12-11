import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, PackageSearch, Search } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import useDebounce from '../hooks/useDebounce';
import { CATEGORIES } from '../utils/format';
import ItemCard from '../components/ItemCard';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import PageHeader from '../components/PageHeader';

const TYPES = [
  { value: '', label: 'All' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
];

export default function Browse() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Any filter change goes back to page 1.
  useEffect(() => setPage(1), [q, type, category]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (q.trim()) params.q = q.trim();
      if (type) params.type = type;
      if (category) params.category = category;
      const res = await api.get('/items', { params });
      setItems(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q, type, category, page]);

  useEffect(() => {
    load();
  }, [load]);

  const hasFilters = q || type || category;
  const clear = () => {
    setSearch('');
    setType('');
    setCategory('');
  };

  return (
    <>
      <PageHeader title="Browse items" subtitle="Search lost and found reports from your community" />

      <div className="card mb-6 flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Search by title, description or location"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search items"
          />
        </div>
        <div className="flex rounded-xl border border-slate-200 p-1 dark:border-white/10" role="group" aria-label="Filter by type">
          {TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setType(t.value)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                type === t.value
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <select className="input lg:w-48" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {error ? (
        <ErrorMessage message={error} onRetry={load} />
      ) : loading ? (
        <Spinner label="Loading items..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title={hasFilters ? 'No items match your search' : 'No reports yet'}
          text={hasFilters ? 'Try different keywords or clear the filters.' : 'Be the first to report a lost or found item.'}
          action={
            hasFilters ? (
              <button onClick={clear} className="btn-secondary">Clear filters</button>
            ) : (
              <Link to="/report/found" className="btn-primary">Report an item</Link>
            )
          }
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{pagination.total} item{pagination.total === 1 ? '' : 's'}</p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => <ItemCard key={item._id} item={item} />)}
          </div>
          {pagination.pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="text-sm text-slate-500 dark:text-slate-400">Page {pagination.page} of {pagination.pages}</span>
              <button className="btn-secondary" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
