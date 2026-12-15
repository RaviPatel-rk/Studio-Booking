import { Route } from 'react-router-dom';
import AdminCatalogPage from './pages/AdminCatalogPage';
import AdminReviewsPage from './pages/AdminReviewsPage';
import AdminStudiosPage from './pages/AdminStudiosPage';
import CreateStudioPage from './pages/CreateStudioPage';
import EditStudioPage from './pages/EditStudioPage';
import FavoritesPage from './pages/FavoritesPage';
import OwnerStudiosPage from './pages/OwnerStudiosPage';
import StudioSchedulePage from './pages/StudioSchedulePage';
import StudioDetailPage from './pages/StudioDetailPage';
import StudioSearchPage from './pages/StudioSearchPage';

/** Public pages for everyone, including guests. */
export const studioPublicRoutes = [
  <Route key="search" path="/studios" element={<StudioSearchPage />} />,
  <Route key="detail" path="/studios/:idOrSlug" element={<StudioDetailPage />} />,
];

/** Customer pages that belong to studio-service (login needed). */
export const studioCustomerRoutes = [<Route key="favorites" path="/account/favorites" element={<FavoritesPage />} />];

/** Owner pages that belong to studio-service. */
export const studioOwnerRoutes = [
  <Route key="list" path="/owner/studios" element={<OwnerStudiosPage />} />,
  <Route key="create" path="/owner/studios/create" element={<CreateStudioPage />} />,
  <Route key="edit" path="/owner/studios/:id/edit" element={<EditStudioPage />} />,
  <Route key="schedule" path="/owner/studios/:id/schedule" element={<StudioSchedulePage />} />,
];

/** Admin pages that belong to studio-service. */
export const studioAdminRoutes = [
  <Route key="all" path="/admin/studios" element={<AdminStudiosPage />} />,
  <Route key="pending" path="/admin/studios/pending" element={<AdminStudiosPage pendingOnly />} />,
  <Route key="catalog" path="/admin/categories" element={<AdminCatalogPage />} />,
  <Route key="reviews" path="/admin/reviews" element={<AdminReviewsPage />} />,
];
