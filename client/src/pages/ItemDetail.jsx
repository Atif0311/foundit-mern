import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, ImageOff, MapPin, Pencil, Tag, Trash2, User } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';
import { StatusBadge, TypeBadge } from '../components/Badges';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [myClaim, setMyClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [message, setMessage] = useState('');
  const [msgError, setMsgError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/items/${id}`);
      setItem(res.data.data);
      if (user) {
        const claims = await api.get('/claims/my');
        setMyClaim(claims.data.data.find((c) => c.item?._id === id) || null);
      }
    } catch (err) {
      setError(err.response?.status === 404 ? 'This item does not exist or was deleted.' : getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Spinner label="Loading item..." />;
  if (error) {
    return (
      <>
        <BackLink />
        <ErrorMessage message={error} />
      </>
    );
  }

  const isOwner = user && item.reportedBy?._id === user.id;
  const canClaim = user && !isOwner && item.type === 'found' && item.status === 'active' && !myClaim;

  const submitClaim = async (e) => {
    e.preventDefault();
    if (message.trim().length < 10) return setMsgError('Please describe why this is yours (at least 10 characters)');
    setMsgError('');
    setSubmitting(true);
    try {
      await api.post('/claims', { itemId: item._id, message: message.trim() });
      toast.success('Claim submitted. The finder will review it.');
      setMessage('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const markResolved = async () => {
    try {
      await api.put(`/items/${item._id}`, { status: 'resolved' });
      toast.success('Marked as resolved');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this report? Any claims on it will be removed too.')) return;
    try {
      await api.delete(`/items/${item._id}`);
      toast.success('Report deleted');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <BackLink />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card overflow-hidden lg:col-span-3">
          <div className="flex h-72 items-center justify-center bg-slate-100 dark:bg-ink-900 sm:h-96">
            {item.image ? (
              <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <ImageOff className="h-10 w-10 text-slate-300 dark:text-slate-600" />
            )}
          </div>
          <div className="p-6">
            <div className="mb-3 flex flex-wrap gap-2">
              <TypeBadge type={item.type} />
              <StatusBadge status={item.status} />
            </div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">{item.title}</h1>
            <p className="mt-3 whitespace-pre-line text-slate-600 dark:text-slate-300">{item.description}</p>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-3 p-6 text-sm">
            <Row icon={Tag} label="Category" value={item.category} />
            <Row icon={MapPin} label="Location" value={item.location} />
            <Row icon={Calendar} label={item.type === 'lost' ? 'Date lost' : 'Date found'} value={formatDate(item.date)} />
            <Row icon={User} label="Reported by" value={item.reportedBy?.name || 'Unknown'} />
          </div>

          {isOwner && (
            <div className="card space-y-3 p-6">
              <h2 className="font-semibold text-slate-900 dark:text-white">Manage this report</h2>
              <div className="flex flex-wrap gap-2">
                <Link to={`/items/${item._id}/edit`} className="btn-secondary"><Pencil className="h-4 w-4" /> Edit</Link>
                {item.status !== 'resolved' && (
                  <button onClick={markResolved} className="btn-secondary"><CheckCircle2 className="h-4 w-4" /> Mark resolved</button>
                )}
                <button onClick={remove} className="btn-danger"><Trash2 className="h-4 w-4" /> Delete</button>
              </div>
              {item.type === 'found' && (
                <Link to="/claims" className="inline-block text-sm font-medium text-violet-600 hover:underline dark:text-violet-300">
                  Review claims on this item
                </Link>
              )}
            </div>
          )}

          {item.type === 'found' && !isOwner && (
            <div className="card p-6">
              <h2 className="font-semibold text-slate-900 dark:text-white">Is this yours?</h2>
              {myClaim ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  Your claim: <StatusBadge status={myClaim.status} />
                  {myClaim.status === 'accepted' && myClaim.owner?.email && (
                    <span>Contact: <a className="font-medium text-violet-600 dark:text-violet-300" href={`mailto:${myClaim.owner.email}`}>{myClaim.owner.email}</a></span>
                  )}
                </p>
              ) : item.status !== 'active' ? (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">This item is no longer available to claim.</p>
              ) : !user ? (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  <Link to="/login" state={{ from: `/items/${item._id}` }} className="font-medium text-violet-600 dark:text-violet-300">Log in</Link> to submit a claim.
                </p>
              ) : (
                canClaim && (
                  <form onSubmit={submitClaim} noValidate className="mt-3 space-y-3">
                    <label className="label" htmlFor="claim">Describe how you can prove ownership</label>
                    <textarea id="claim" rows={4} className="input resize-none" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} placeholder="Unique marks, contents, when and where you lost it..." />
                    {msgError && <p className="field-error">{msgError}</p>}
                    <button type="submit" className="btn-primary w-full" disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Submit claim'}
                    </button>
                  </form>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function BackLink() {
  return (
    <Link to="/" className="mb-5 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-violet-600 dark:text-slate-400">
      <ArrowLeft className="h-4 w-4" /> Back to browse
    </Link>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="font-medium text-slate-800 dark:text-slate-100">{value}</p>
      </div>
    </div>
  );
}
