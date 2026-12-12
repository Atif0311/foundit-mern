import { Link } from 'react-router-dom';
import { Frown } from 'lucide-react';
import EmptyState from '../components/EmptyState';

export default function NotFound() {
  return (
    <EmptyState
      icon={Frown}
      title="Page not found"
      text="The page you are looking for doesn't exist."
      action={<Link to="/" className="btn-primary">Back to browse</Link>}
    />
  );
}
