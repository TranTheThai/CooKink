import React from 'react';
import {
  Navigate,
  Outlet,
  Route,
  createBrowserRouter,
  createRoutesFromElements,
  type LoaderFunctionArgs,
  type UIMatch,
} from 'react-router-dom';
import AuthModal from '../components/auth/AuthModal';
import RoleRoute from './shared/components/RoleRoute';
import ProtectedRoute from './shared/components/ProtectedRoute';
import RouteScrollToTop from './shared/components/RouteScrollToTop';
import AccessDeniedPage from './shared/pages/AccessDeniedPage';
import AdminLayout from './admin/layout/AdminLayout';
import AdminDashboardPage from './admin/pages/AdminDashboardPage';
import AdminUsersPage from './admin/pages/AdminUsersPage';
import AdminRecipesPage from './admin/pages/AdminRecipesPage';
import AdminCategoriesPage from './admin/pages/AdminCategoriesPage';
import AdminPostsPage from './admin/pages/AdminPostsPage';
import AdminReportsPage from './admin/pages/AdminReportsPage';
import AdminSettingsPage from './admin/pages/AdminSettingsPage';
import AdminLoginPage from './admin/pages/AdminLoginPage';
import UserLayout from './user/layout/UserLayout';
import FeedPage from '../pages/feed/FeedPage';
import SearchPage from '../pages/feed/SearchPage';
import PostDetailPage from '../pages/post/PostDetailPage';
import ContentLibraryPage from '../pages/recipe/ContentLibraryPage';
import CreateRecipePage from '../pages/recipe/CreateRecipePage';
import RecipeDetailPage from '../pages/recipe/RecipeDetailPage';
import RecipesCollectionPage from '../pages/recipe/RecipesCollectionPage';
import CollectionDetailPage from '../pages/collection/CollectionDetailPage';
import NotFoundPage from '../pages/system/NotFoundPage';
import EditProfilePage from '../pages/user/EditProfilePage';
import ProfilePage from '../pages/user/ProfilePage';
import SettingsPage from '../pages/user/SettingsPage';
import MessagesPage from '../pages/messages/MessagesPage';
import PremiumPage from '../pages/premium/PremiumPage';
import PaymentSuccessPage from '../pages/payment/PaymentSuccessPage';
import PaymentCancelPage from '../pages/payment/PaymentCancelPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import ChangePasswordPage from '../pages/auth/ChangePasswordPage';
import { getRecipe } from '../services/recipes';
import i18n from '../i18n';

type CrumbItem = {
  label: string;
  to?: string;
};

type CrumbValue = string | CrumbItem | CrumbItem[] | null;

type RecipeBreadcrumbSource = 'post' | 'recipes';

type RecipeBreadcrumbData = {
  source: RecipeBreadcrumbSource;
  postId: string;
  postTitle: string;
  recipeTitle: string;
};

const AUTH_TOKEN_KEY = 'cookink-auth-token';
const RECIPE_FALLBACK_CRUMB = i18n.t('router.crumb.recipeDetail');
const POST_FALLBACK_CRUMB = i18n.t('router.crumb.post');

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

const readAuthToken = () => {
  if (typeof window === 'undefined') return undefined;
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  return token || undefined;
};

const extractRecipeTitle = (value: unknown) => {
  if (!value || typeof value !== 'object') return '';
  const record = value as Record<string, unknown>;
  return toNonEmptyString(record.title) || toNonEmptyString(record.name);
};

const resolveRecipeSource = (requestUrl: string): Omit<RecipeBreadcrumbData, 'recipeTitle'> => {
  const url = new URL(requestUrl);
  const from = toNonEmptyString(url.searchParams.get('from')).toLowerCase();
  const source: RecipeBreadcrumbSource = from === 'post' ? 'post' : 'recipes';

  return {
    source,
    postId: toNonEmptyString(url.searchParams.get('postId')),
    postTitle: toNonEmptyString(url.searchParams.get('postTitle')),
  };
};

const loadRecipeBreadcrumb = async ({
  params,
  request,
}: LoaderFunctionArgs): Promise<RecipeBreadcrumbData> => {
  const sourceContext = resolveRecipeSource(request.url);
  const recipeId = toNonEmptyString(params.id);
  if (!recipeId) {
    return {
      ...sourceContext,
      recipeTitle: '',
    };
  }

  try {
    const recipe = await getRecipe(recipeId, readAuthToken());
    const recipeTitle = extractRecipeTitle(recipe);
    return {
      ...sourceContext,
      recipeTitle,
    };
  } catch {
    return {
      ...sourceContext,
      recipeTitle: '',
    };
  }
};

const recipeSectionCrumb = (): CrumbValue => {
  if (typeof window === 'undefined') {
    return { label: i18n.t('router.crumb.recipes'), to: '/?tab=recipes' };
  }
  const from = toNonEmptyString(
    new URLSearchParams(window.location.search).get('from'),
  ).toLowerCase();
  if (from === 'post') return null;

  return {
    label: i18n.t('router.crumb.recipes'),
    to: '/?tab=recipes',
  };
};

const recipeDetailCrumb = (match: UIMatch): CrumbValue => {
  const data = (match.data ?? null) as RecipeBreadcrumbData | null;
  const recipeTitle = toNonEmptyString(data?.recipeTitle) || RECIPE_FALLBACK_CRUMB;

  if (data?.source === 'post') {
    const postTitle = toNonEmptyString(data.postTitle) || POST_FALLBACK_CRUMB;
    const postId = toNonEmptyString(data.postId);

    return [
      { label: i18n.t('router.crumb.explore'), to: '/?tab=explore' },
      postId
        ? { label: postTitle, to: `/post/${encodeURIComponent(postId)}` }
        : { label: postTitle },
      { label: recipeTitle, to: match.pathname },
    ];
  }

  return {
    label: recipeTitle,
    to: match.pathname,
  };
};

const AppRouteShell: React.FC = () => (
  <>
    <RouteScrollToTop />
    <Outlet />
  </>
);

export const appRouter = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppRouteShell />}>
      <Route path="/auth" element={<AuthModal mode="signin" />} />
      <Route path="/login" element={<AuthModal mode="signin" />} />
      <Route path="/register" element={<AuthModal mode="signup" />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route
        path="/admin"
        element={
          <RoleRoute
            allowedRoles={['admin']}
            fallbackPath="/404"
            unauthenticatedFallbackPath="/404"
            requireAdminLoginSession
          >
            <AdminLayout />
          </RoleRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="recipes" element={<AdminRecipesPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="posts" element={<AdminPostsPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="/" element={<UserLayout />}>
        <Route index element={<FeedPage />} />
        <Route
          path="forgot-password"
          element={<ForgotPasswordPage />}
          handle={{ crumb: { label: i18n.t('router.crumb.forgotPassword') } }}
        />
        <Route
          path="reset-password"
          element={<ResetPasswordPage />}
          handle={{ crumb: { label: i18n.t('router.crumb.resetPassword') } }}
        />
        <Route
          path="change-password"
          element={
            <ProtectedRoute>
              <ChangePasswordPage />
            </ProtectedRoute>
          }
          handle={{ crumb: { label: i18n.t('router.crumb.changePassword') } }}
        />
        <Route
          path="search"
          element={<SearchPage />}
          handle={{ crumb: { label: i18n.t('router.crumb.search') } }}
        />

        <Route
          path="post"
          handle={{ crumb: { label: i18n.t('router.crumb.posts'), to: '/?tab=explore' } }}
        >
          <Route
            path=":id"
            element={<PostDetailPage />}
            handle={{ crumb: { label: i18n.t('router.crumb.postDetail') } }}
          />
        </Route>

        <Route path="recipes" handle={{ crumb: recipeSectionCrumb }}>
          <Route
            path="new"
            element={
              <ProtectedRoute>
                <CreateRecipePage />
              </ProtectedRoute>
            }
            handle={{ crumb: { label: i18n.t('router.crumb.createRecipe') } }}
          />
          
          <Route path="recommended" element={<RecipesCollectionPage collectionType="recommended" />} handle={{ crumb: { label: 'Đề xuất cho bạn' } }} />
          <Route path="latest" element={<RecipesCollectionPage collectionType="latest" />} handle={{ crumb: { label: 'Vừa lên sóng' } }} />
          <Route path="popular" element={<RecipesCollectionPage collectionType="popular" />} handle={{ crumb: { label: 'Thịnh hành' } }} />
          <Route path="recently-viewed" element={<RecipesCollectionPage collectionType="recently-viewed" />} handle={{ crumb: { label: 'Xem gần đây' } }} />

          <Route
            path=":id/:slug"
            loader={loadRecipeBreadcrumb}
            element={<RecipeDetailPage />}
            handle={{ crumb: recipeDetailCrumb }}
          />

          <Route path=":id" loader={loadRecipeBreadcrumb} handle={{ crumb: recipeDetailCrumb }}>
            <Route index element={<RecipeDetailPage />} />
            <Route
              path="edit"
              element={
                <ProtectedRoute>
                  <CreateRecipePage />
                </ProtectedRoute>
              }
              handle={{ crumb: { label: i18n.t('router.crumb.edit') } }}
            />
          </Route>
        </Route>

        <Route path="recipe" handle={{ crumb: recipeSectionCrumb }}>
          <Route
            path=":id/:slug?"
            loader={loadRecipeBreadcrumb}
            element={<RecipeDetailPage />}
            handle={{ crumb: recipeDetailCrumb }}
          />
        </Route>

        <Route path="create-recipe" element={<Navigate to="/recipes/new" replace />} />
        <Route path="create" element={<Navigate to="/recipes/new" replace />} />
        <Route path="create-recipe-classic" element={<Navigate to="/recipes/new" replace />} />

        <Route
          path="create-recipe/:id/edit"
          element={
            <ProtectedRoute>
              <CreateRecipePage />
            </ProtectedRoute>
          }
          handle={{ crumb: { label: i18n.t('router.crumb.edit') } }}
        />

        <Route
          path="library"
          element={
            <ProtectedRoute>
              <ContentLibraryPage />
            </ProtectedRoute>
          }
          handle={{ crumb: { label: i18n.t('router.crumb.library') } }}
        />
        <Route path="saved" element={<Navigate to="/library" replace />} />

        <Route
          path="collections/:collectionId"
          element={<CollectionDetailPage />}
          handle={{ crumb: { label: 'Bộ sưu tập' } }}
        />

        <Route
          path="messages"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
          handle={{ crumb: { label: i18n.t('router.crumb.messages') } }}
        />

        <Route
          path="profile"
          handle={{ crumb: { label: i18n.t('router.crumb.profile') } }}
        >
          <Route index element={<Navigate to="/404" replace />} />
          <Route
            path="settings"
            element={<SettingsPage />}
            handle={{ crumb: { label: i18n.t('router.crumb.settings') } }}
          />
          <Route path=":identifier" element={<ProfilePage />} />
        </Route>

        <Route path="settings" element={<Navigate to="/profile/settings" replace />} />

        <Route
          path="personal"
          element={
            <ProtectedRoute>
              <EditProfilePage />
            </ProtectedRoute>
          }
          handle={{
            crumb: [
              { label: i18n.t('router.crumb.profile') },
              { label: i18n.t('router.crumb.editProfile') },
            ],
          }}
        />

        <Route path="premium" handle={{ crumb: { label: i18n.t('router.crumb.premium') } }}>
          <Route index element={<PremiumPage />} />
          <Route
            path="success"
            element={
              <ProtectedRoute>
                <PaymentSuccessPage />
              </ProtectedRoute>
            }
            handle={{ crumb: { label: i18n.t('router.crumb.paymentConfirmation') } }}
          />
          <Route
            path="cancel"
            element={<PaymentCancelPage />}
            handle={{ crumb: { label: i18n.t('router.crumb.paymentCancelled') } }}
          />
        </Route>

        <Route path="payment" handle={{ crumb: { label: i18n.t('router.crumb.payment') } }}>
          <Route
            path="success"
            element={
              <ProtectedRoute>
                <PaymentSuccessPage />
              </ProtectedRoute>
            }
            handle={{ crumb: { label: i18n.t('router.crumb.paymentSuccess') } }}
          />
          <Route
            path="cancel"
            element={<PaymentCancelPage />}
            handle={{ crumb: { label: i18n.t('router.crumb.paymentCancelled') } }}
          />
        </Route>

        <Route
          path="403"
          element={<AccessDeniedPage />}
          handle={{ crumb: { label: i18n.t('router.crumb.accessDenied') } }}
        />
        <Route path="404" element={<NotFoundPage />} handle={{ standalone: true }} />
        <Route path="*" element={<NotFoundPage />} handle={{ standalone: true }} />
      </Route>
    </Route>,
  ),
);
