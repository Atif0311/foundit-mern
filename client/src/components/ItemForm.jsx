import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { CATEGORIES, todayInput, toInputDate } from '../utils/format';
import { compressImage } from '../utils/image';

// Shared by the "report" and "edit" pages. `type` only changes the labels.
export default function ItemForm({ type, initial, submitLabel, submitting, onSubmit }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    category: initial?.category || '',
    location: initial?.location || '',
    date: initial ? toInputDate(initial.date) : todayInput(),
    image: initial?.image || '',
  });
  const [errors, setErrors] = useState({});
  const [imgError, setImgError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = 'Title must be at least 3 characters';
    if (form.description.trim().length < 10) e.description = 'Description must be at least 10 characters';
    if (!form.category) e.category = 'Choose a category';
    if (!form.location.trim()) e.location = 'Location is required';
    if (!form.date) e.date = 'Date is required';
    else if (form.date > todayInput()) e.date = 'Date cannot be in the future';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgError('');
    try {
      const data = await compressImage(file);
      setForm((f) => ({ ...f, image: data }));
    } catch (err) {
      setImgError(err.message);
    }
    e.target.value = '';
  };

  const submit = (e) => {
    e.preventDefault();
    if (validate()) onSubmit({ ...form, title: form.title.trim(), description: form.description.trim(), location: form.location.trim() });
  };

  const dateLabel = type === 'lost' ? 'Date lost' : 'Date found';

  return (
    <form onSubmit={submit} noValidate className="card space-y-5 p-6">
      <div>
        <label className="label" htmlFor="title">Title</label>
        <input id="title" className="input" value={form.title} onChange={set('title')} placeholder={type === 'lost' ? 'e.g. Black leather wallet' : 'e.g. Set of car keys'} maxLength={100} />
        {errors.title && <p className="field-error">{errors.title}</p>}
      </div>

      <div>
        <label className="label" htmlFor="description">Description</label>
        <textarea id="description" rows={4} className="input resize-none" value={form.description} onChange={set('description')} placeholder="Colour, brand, distinguishing marks..." maxLength={1000} />
        {errors.description && <p className="field-error">{errors.description}</p>}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" className="input" value={form.category} onChange={set('category')}>
            <option value="">Select category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {errors.category && <p className="field-error">{errors.category}</p>}
        </div>
        <div>
          <label className="label" htmlFor="date">{dateLabel}</label>
          <input id="date" type="date" max={todayInput()} className="input" value={form.date} onChange={set('date')} />
          {errors.date && <p className="field-error">{errors.date}</p>}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="location">Location</label>
        <input id="location" className="input" value={form.location} onChange={set('location')} placeholder="e.g. Main library, 2nd floor" maxLength={150} />
        {errors.location && <p className="field-error">{errors.location}</p>}
      </div>

      <div>
        <span className="label">Photo <span className="font-normal text-slate-400">(optional)</span></span>
        {form.image ? (
          <div className="relative inline-block">
            <img src={form.image} alt="Preview" className="h-36 rounded-xl border border-slate-200 object-cover dark:border-white/10" />
            <button type="button" onClick={() => setForm((f) => ({ ...f, image: '' }))} aria-label="Remove photo" className="absolute -right-2 -top-2 rounded-full bg-rose-600 p-1 text-white shadow">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-8 text-sm text-slate-500 transition hover:border-violet-500 hover:text-violet-600 dark:border-white/15 dark:text-slate-400">
            <ImagePlus className="h-6 w-6" />
            Click to upload an image
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </label>
        )}
        {imgError && <p className="field-error">{imgError}</p>}
      </div>

      <div className="flex justify-end pt-2">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
