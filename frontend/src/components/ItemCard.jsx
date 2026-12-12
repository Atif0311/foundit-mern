import { Link } from 'react-router-dom';
import { Calendar, ImageOff, MapPin } from 'lucide-react';
import { StatusBadge, TypeBadge } from './Badges';
import { formatDate } from '../utils/format';

export default function ItemCard({ item }) {
  return (
    <Link
      to={`/items/${item._id}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative h-40 bg-slate-100 dark:bg-ink-900">
        {item.image ? (
          <img src={item.image} alt={item.title} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-300 dark:text-slate-600">
            <ImageOff className="h-8 w-8" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <TypeBadge type={item.type} />
          {item.status !== 'active' && <StatusBadge status={item.status} />}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium text-violet-600 dark:text-violet-300">{item.category}</p>
        <h3 className="mt-0.5 line-clamp-1 font-semibold text-slate-900 group-hover:text-violet-600 dark:text-white">
          {item.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{item.description}</p>
        <div className="mt-auto space-y-1 pt-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{item.location}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {formatDate(item.date)}
          </p>
        </div>
      </div>
    </Link>
  );
}
