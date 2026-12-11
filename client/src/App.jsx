import { Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import Browse from './pages/Browse';
import ItemDetail from './pages/ItemDetail';
import ReportItem from './pages/ReportItem';
import EditItem from './pages/EditItem';
import Claims from './pages/Claims';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      {/* Public, no sidebar */}
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />

      <Route element={<AppLayout />}>
        {/* Public pages inside the app shell */}
        <Route path="/" element={<Browse />} />
        <Route path="/items/:id" element={<ItemDetail />} />

        {/* Need a logged-in user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/report/:type" element={<ReportItem />} />
          <Route path="/items/:id/edit" element={<EditItem />} />
          <Route path="/claims" element={<Claims />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
