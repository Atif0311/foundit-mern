import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ItemForm from '../components/ItemForm';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

export default function EditItem() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get(`/items/${id}`)
      .then((res) => {
        const it = res.data.data;
        if (it.reportedBy?._id !== user.id) setError('You can only edit your own reports.');
        else setItem(it);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, user.id]);

  const submit = async (data) => {
    setSubmitting(true);
    try {
      await api.put(`/items/${id}`, data);
      toast.success('Report updated');
      navigate(`/items/${id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Edit report" subtitle="Update the details of your report" />
      <ItemForm type={item.type} initial={item} submitLabel="Save changes" submitting={submitting} onSubmit={submit} />
    </div>
  );
}
