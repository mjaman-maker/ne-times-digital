import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PageLoader } from "@/components/ui";
import { CmsProfile, CmsSettings, CmsTeam } from "./admin";
import { CmsCategories } from "./categories";
import { CmsLayout } from "./CmsLayout";
import { CmsComments, CmsInbox, CmsSubscribers } from "./community";
import { CmsDashboard } from "./dashboard";
import { CmsLogin } from "./login";
import { CmsPages } from "./pages";
import { CmsStories } from "./stories";
import { CmsVideos } from "./videos";

// Quill is only downloaded when an editor opens.
const StoryEditor = lazy(() => import("./editor"));
const PageEditor = lazy(() => import("./pageEditor"));

function LegacyEditorRedirect() {
  const { id } = useParams();
  return <Navigate to={`/cms/stories/${id}`} replace />;
}

export default function CmsApp() {
  const editor = (el: React.ReactNode) => (
    <Suspense fallback={<PageLoader label="Loading editor…" />}>{el}</Suspense>
  );
  return (
    <Routes>
      <Route path="login" element={<CmsLogin />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<CmsLayout />}>
          <Route index element={<CmsDashboard />} />
          <Route path="dashboard" element={<Navigate to="/cms" replace />} />
          <Route path="editor/:id" element={<LegacyEditorRedirect />} />
          <Route path="stories" element={<CmsStories />} />
          <Route path="stories/:id" element={editor(<StoryEditor />)} />
          <Route path="videos" element={<CmsVideos />} />
          <Route path="pages" element={<CmsPages />} />
          <Route path="pages/:slug" element={editor(<PageEditor />)} />
          <Route path="comments" element={<CmsComments />} />
          <Route path="inbox" element={<CmsInbox />} />
          <Route path="subscribers" element={<CmsSubscribers />} />
          <Route path="profile" element={<CmsProfile />} />
          <Route element={<ProtectedRoute requireAdmin />}>
            <Route path="categories" element={<CmsCategories />} />
            <Route path="team" element={<CmsTeam />} />
            <Route path="settings" element={<CmsSettings />} />
          </Route>
          <Route path="*" element={<Navigate to="/cms" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
