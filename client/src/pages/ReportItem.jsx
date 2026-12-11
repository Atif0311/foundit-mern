import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import ItemForm from '../components/ItemForm';
import PageHeader from '../components/PageHeader';

export default function ReportItem() {
  const { type } = useParams(); // 'lost' | 'found'
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  if (type !== 'lost' && type !== 'found') return <Navigate to="/" replace />;

  const submit = async (data) => {
    setSubmitting(true);
    try {
      const res = await api.post('/items', { ...data, type, image: data.image || undefined });
      toast.success(`${type === 'lost' ? 'Lost' : 'Found'} item reported`);
      navigate(`/items/${res.data.data._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={type === 'lost' ? 'Report a lost item' : 'Report a found item'}
        subtitle={type === 'lost' ? 'Tell us what you lost so finders can reach you' : 'Describe what you found so the owner can claim it'}
      />
      {/* key resets the form when switching between /report/lost and /report/found */}
      <ItemForm key={type} type={type} submitLabel="Submit report" submitting={submitting} onSubmit={submit} />
    </div>
  );
}
