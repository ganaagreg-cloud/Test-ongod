import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Skeleton } from '@ongod/ui-web';
import { useAuth } from './auth/AuthContext';
import { LoginPage } from './auth/LoginPage';
import { Shell } from './layout/Shell';
import { CategoriesPage } from './pages/Categories';
import { DashboardPage } from './pages/Dashboard';
import { BulkUploadPage } from './pages/BulkUpload';
import { EpisodeEditPage } from './pages/EpisodeEdit';
import { EpisodesPage } from './pages/Episodes';
import { AppSettingsPage } from './pages/AppSettings';
import { AuditPage } from './pages/Audit';
import { RenewalsPage } from './pages/Renewals';
import { PaymentsPage } from './pages/Payments';
import { PlaylistEditPage } from './pages/PlaylistEdit';
import { PlaylistsPage } from './pages/Playlists';
import { SeriesEditPage } from './pages/SeriesEdit';
import { SeriesPage } from './pages/Series';
import { ChangePasswordPage } from './pages/ChangePassword';
import { CommentsPage } from './pages/Comments';
import { GiftsPage } from './pages/Gifts';
import { PlansPage } from './pages/Plans';
import { TagsPage } from './pages/Tags';
import { UserDetailPage } from './pages/UserDetail';
import { UsersPage } from './pages/Users';

// Dev-only component page (/admin/dev/ui). The import sits inside an `import.meta.env.DEV` block,
// which Vite replaces with `false` in production, so the bundler drops it.
let DevPage: ComponentType | undefined;
if (import.meta.env.DEV) {
  DevPage = lazy(() => import('@ongod/ui-web/gallery'));
}

export function App() {
  const { gate } = useAuth();

  if (DevPage && window.location.pathname.replace(/\/$/, '').endsWith('/dev/ui')) {
    return (
      <Suspense>
        <DevPage />
      </Suspense>
    );
  }

  switch (gate.stage) {
    case 'loading':
      return (
        <main className="admin-auth" aria-busy="true">
          <Skeleton width="40%" />
        </main>
      );
    case 'anonymous':
      return <LoginPage />;
    case 'forbidden':
      return <LoginPage forbidden={gate} />;
    case 'ready':
      return (
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<DashboardPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="plans" element={<PlansPage />} />
            <Route path="gifts" element={<GiftsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="users/:id" element={<UserDetailPage />} />
            <Route path="episodes" element={<EpisodesPage />} />
            <Route path="episodes/upload" element={<BulkUploadPage />} />
            <Route path="episodes/:id" element={<EpisodeEditPage />} />
            <Route path="series" element={<SeriesPage />} />
            <Route path="series/new" element={<SeriesEditPage />} />
            <Route path="series/:id" element={<SeriesEditPage />} />
            <Route path="playlists" element={<PlaylistsPage />} />
            <Route path="playlists/new" element={<PlaylistEditPage />} />
            <Route path="playlists/:id" element={<PlaylistEditPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="tags" element={<TagsPage />} />
            <Route path="comments" element={<CommentsPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="app-settings" element={<AppSettingsPage />} />
            <Route path="renewals" element={<RenewalsPage />} />
            <Route path="password" element={<ChangePasswordPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      );
  }
}
