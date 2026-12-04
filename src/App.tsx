import { lazy, Suspense } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  RouterProvider,
} from "react-router-dom";
import { Layout } from "./components/Layout";
import { FeedbackProvider, PageLoader } from "./components/ui";
import { AuthProvider } from "./contexts/AuthContext";
import { SiteProvider } from "./contexts/SiteContext";
import { Home } from "./routes/index";
import {
  AuthorPage,
  CategoryPage,
  LatestPage,
  OpinionPage,
  SearchPage,
  TrendingPage,
} from "./routes/lists";
import {
  ContactPage,
  ErrorBoundary,
  NotFound,
  StaticPage,
  UnsubscribedPage,
  VideosPage,
} from "./routes/misc";
import { PreviewPage, StoryPage } from "./routes/story";

// The CMS (and its rich-text editor) is a separate download, only for staff.
const CmsApp = lazy(() => import("./routes/cms/CmsApp"));

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="latest" element={<LatestPage />} />
        <Route path="trending" element={<TrendingPage />} />
        <Route path="opinion" element={<OpinionPage />} />
        <Route path="videos" element={<VideosPage />} />
        <Route path="category/:slug" element={<CategoryPage />} />
        <Route path="story/:slug" element={<StoryPage />} />
        <Route path="preview/:id" element={<PreviewPage />} />
        <Route path="author/:id" element={<AuthorPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="page/:slug" element={<StaticPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="newsletter/unsubscribed" element={<UnsubscribedPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route
        path="/cms/*"
        element={
          <Suspense fallback={<PageLoader label="Loading CMS…" />}>
            <CmsApp />
          </Suspense>
        }
      />
    </>,
  ),
);

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SiteProvider>
          <FeedbackProvider>
            <RouterProvider router={router} />
          </FeedbackProvider>
        </SiteProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
