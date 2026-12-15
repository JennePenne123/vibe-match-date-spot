import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { DEFAULT_STALE_TIME, DEFAULT_GC_TIME } from "@/config/queryConfig";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/**
 * Wraps the app routes in the page-level ErrorBoundary and resets it
 * whenever the pathname changes, so a broken page never sticks its
 * fallback across a navigation (e.g. after pressing "Back").
 */
function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary level="page" resetKey={pathname}>
      {children}
    </ErrorBoundary>
  );
}
import { ThemeProvider } from "next-themes";
import AdminRouteGuard from "./components/AdminRouteGuard";
import { AdminPermissionGuard } from "./components/admin/AdminPermissionGuard";
import { AuthProvider } from "./contexts/AuthContext";
import { AppProvider } from "./contexts/AppContext";
import ErrorBoundary from "./components/ErrorBoundary";
import NotificationSystem from "./components/NotificationSystem";
import PushNotificationPrompt from "./components/PushNotificationPrompt";
import OfflineBanner from "./components/OfflineBanner";
import PullToRefresh from "./components/PullToRefresh";
import { OnlineStatusProvider } from "./contexts/OnlineStatusContext";
import GeoPrivacyBanner from "./components/GeoPrivacyBanner";
import PendingReferralHandler from "./components/PendingReferralHandler";
import AppLayout from "./components/AppLayout";
import LoadingSpinner from "./components/LoadingSpinner";
import { useAppUsageTracking } from "./hooks/useImplicitSignals";

function AppUsageTracker() {
  useAppUsageTracking();
  return null;
}

// All routes – lazy loaded to keep preview boot fast
const Landing = lazy(() => import("./pages/Landing"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const MoodCheckIn = lazy(() => import("./pages/MoodCheckIn"));
const Home = lazy(() => import("./pages/Home"));
const Preferences = lazy(() => import("./pages/Preferences"));
const Friends = lazy(() => import("./pages/Friends"));

const Results = lazy(() => import("./pages/Results"));
const VenueDetail = lazy(() => import("./pages/VenueDetail"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Venues = lazy(() => import("./pages/Venues"));
const MyFriends = lazy(() => import("./pages/MyFriends"));
const MyVenues = lazy(() => import("./pages/MyVenues"));
const Invitations = lazy(() => import("./pages/Invitations"));
const Chats = lazy(() => import("./pages/Chats"));
const GroupDates = lazy(() => import("./pages/GroupDates"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AIRecommendations = lazy(() => import("./pages/AIRecommendations"));
const SmartDatePlanning = lazy(() => import("./pages/SmartDatePlanning"));
const AIInsights = lazy(() => import("./pages/AIInsights"));
const Rewards = lazy(() => import("./pages/Rewards"));
const Impressum = lazy(() => import("./pages/Impressum"));
const Datenschutz = lazy(() => import("./pages/Datenschutz"));
const AGB = lazy(() => import("./pages/AGB"));
const Widerrufsformular = lazy(() => import("./pages/Widerrufsformular"));
const Kontakt = lazy(() => import("./pages/Kontakt"));
const DsgvoRequests = lazy(() => import("./pages/DsgvoRequests"));
const AuthCallback = lazy(() => import("./pages/auth/Callback"));

// Partner routes – lazy loaded
const PartnerDashboard = lazy(() => import("./pages/partner/Dashboard"));
const PartnerOnboarding = lazy(() => import("./pages/partner/Onboarding"));
const PartnerDehogaOnboarding = lazy(() => import("./pages/partner/DehogaOnboarding"));
const PartnerVouchers = lazy(() => import("./pages/partner/Vouchers"));
const PartnerVenues = lazy(() => import("./pages/partner/Venues"));
const PartnerReports = lazy(() => import("./pages/partner/Reports"));
const PartnerQRCode = lazy(() => import("./pages/partner/QRCode"));
const PartnerNetworkMap = lazy(() => import("./pages/partner/NetworkMap"));
const PartnerProfile = lazy(() => import("./pages/partner/Profile"));
const PartnerCityRankings = lazy(() => import("./pages/partner/CityRankings"));
const PartnerNotifications = lazy(() => import("./pages/partner/Notifications"));
const PartnerVenueComparison = lazy(() => import("./pages/partner/VenueComparison"));
const PartnerTerms = lazy(() => import("./pages/partner/Terms"));
const PartnerPrivacy = lazy(() => import("./pages/partner/Privacy"));
const PartnerStaff = lazy(() => import("./pages/partner/Staff"));
const JoinStaff = lazy(() => import("./pages/JoinStaff"));
const JoinGroup = lazy(() => import("./pages/JoinGroup"));
const SharedBoard = lazy(() => import("./pages/SharedBoard"));
const DateLink = lazy(() => import("./pages/DateLink"));
const DateLinkNew = lazy(() => import("./pages/DateLinkNew"));
const StaffScanner = lazy(() => import("./pages/staff/Scanner"));

// Admin routes – lazy loaded
const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminAnalytics = lazy(() => import("./pages/admin/Analytics"));
const AdminUsers = lazy(() => import("./pages/admin/Users"));
const AdminModeration = lazy(() => import("./pages/admin/Moderation"));
const AdminSystemHealth = lazy(() => import("./pages/admin/SystemHealth"));
const AdminErrors = lazy(() => import("./pages/admin/Errors"));
const AdminTeam = lazy(() => import("./pages/admin/Team"));
const AdminMfaSetup = lazy(() => import("./pages/admin/MfaSetup"));
const AdminMfaChallenge = lazy(() => import("./pages/admin/MfaChallenge"));
const AdminAuditLog = lazy(() => import("./pages/admin/AuditLog"));
const AdminVenueDiscovery = lazy(() => import("./pages/admin/VenueDiscovery"));
const AdminCostMonitoring = lazy(() => import("./pages/admin/CostMonitoring"));

// Demo/debug routes – lazy loaded
const Debug = lazy(() => import("./pages/Debug"));
const Control = lazy(() => import("./pages/Control"));
const ShareholderReport = lazy(() => import("./pages/ShareholderReport"));
const AIVenueCardDemo = lazy(() => import("./pages/AIVenueCardDemo"));
const PremiumDesignSystemDemo = lazy(() => import("./pages/PremiumDesignSystemDemo"));
const RatingDemo = lazy(() => import("./pages/RatingDemo"));
const VenueDesignSystemDemo = lazy(() => import("./pages/VenueDesignSystemDemo"));
const ModernDesignSystemDemo = lazy(() => import("./pages/ModernDesignSystemDemo"));

// Suspense fallback – minimal spinner
const LazyFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <LoadingSpinner size="lg" />
  </div>
);

// Wrap lazy page in Suspense + AppLayout
function LazyPage({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LazyFallback />}>
      <AppLayout>{children}</AppLayout>
    </Suspense>
  );
}

function LazyPageNoLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LazyFallback />}>{children}</Suspense>;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error && typeof error === 'object' && 'status' in error) {
          const status = error.status as number;
          if (status >= 400 && status < 500) return false;
        }
        return failureCount < 3;
      },
      staleTime: DEFAULT_STALE_TIME, // 5 minutes – balanced freshness
      gcTime: DEFAULT_GC_TIME, // 30 minutes – keep unused data in cache longer
      refetchOnWindowFocus: false, // prevent unnecessary refetches on tab switch
      refetchOnReconnect: true, // auto-refetch after offline recovery
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => (
  <ErrorBoundary level="app">
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="hioutz-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <AuthProvider>
            <AppProvider>
              <OnlineStatusProvider>
              <NotificationSystem>
                <OfflineBanner />
                <PullToRefresh />
                <GeoPrivacyBanner />
                <PushNotificationPrompt />
                <AppUsageTracker />
                <PendingReferralHandler />
                <RoutedErrorBoundary>
                  <Routes>
                    {/* Public routes without layout */}
                    <Route path="/" element={<LazyPageNoLayout><Landing /></LazyPageNoLayout>} />
                    <Route path="/index" element={<Navigate to="/" replace />} />
                    <Route path="/index.html" element={<Navigate to="/" replace />} />
                    <Route path="/welcome" element={<LazyPageNoLayout><Onboarding /></LazyPageNoLayout>} />
                    <Route path="/mood" element={<LazyPageNoLayout><MoodCheckIn /></LazyPageNoLayout>} />
                    <Route path="/reset-password" element={<LazyPageNoLayout><ResetPassword /></LazyPageNoLayout>} />
                    <Route path="/auth" element={<Navigate to="/?auth=required" replace />} />
                    <Route path="/auth/callback" element={<LazyPageNoLayout><AuthCallback /></LazyPageNoLayout>} />
                    <Route path="/register-login" element={<Navigate to="/?auth=required" replace />} />
                    
                    {/* Protected routes with responsive layout */}
                    <Route path="/home" element={<LazyPage><Home /></LazyPage>} />
                    <Route path="/preferences" element={<LazyPage><Preferences /></LazyPage>} />
                    <Route path="/friends" element={<LazyPage><Friends /></LazyPage>} />
                    
                    <Route path="/results" element={<LazyPage><Results /></LazyPage>} />
                    <Route path="/venue/:id" element={<LazyPage><VenueDetail /></LazyPage>} />
                    <Route path="/profile" element={<LazyPage><Profile /></LazyPage>} />
                    <Route path="/settings" element={<LazyPage><Settings /></LazyPage>} />
                    <Route path="/venues" element={<LazyPage><Venues /></LazyPage>} />
                    <Route path="/my-friends" element={<LazyPage><MyFriends /></LazyPage>} />
                    <Route path="/my-venues" element={<LazyPage><MyVenues /></LazyPage>} />
                    <Route path="/favorites" element={<LazyPage><MyVenues /></LazyPage>} />
                    <Route path="/invitations" element={<LazyPage><Invitations /></LazyPage>} />
                    <Route path="/chats" element={<LazyPage><Chats /></LazyPage>} />
                    <Route path="/group-dates" element={<LazyPage><GroupDates /></LazyPage>} />
                    <Route path="/ai-recommendations" element={<LazyPage><AIRecommendations /></LazyPage>} />
                    <Route path="/ai-insights" element={<LazyPage><AIInsights /></LazyPage>} />
                    <Route path="/plan-date" element={<LazyPage><SmartDatePlanning /></LazyPage>} />
                    <Route path="/rewards" element={<LazyPage><Rewards /></LazyPage>} />
                    
                    {/* Legal pages – accessible without auth */}
                    <Route path="/impressum" element={<LazyPageNoLayout><Impressum /></LazyPageNoLayout>} />
                    <Route path="/datenschutz" element={<LazyPageNoLayout><Datenschutz /></LazyPageNoLayout>} />
                    <Route path="/agb" element={<LazyPageNoLayout><AGB /></LazyPageNoLayout>} />
                    <Route path="/widerrufsformular" element={<LazyPageNoLayout><Widerrufsformular /></LazyPageNoLayout>} />
                    <Route path="/unsubscribe" element={<LazyPageNoLayout><Unsubscribe /></LazyPageNoLayout>} />
                    <Route path="/kontakt" element={<LazyPageNoLayout><Kontakt /></LazyPageNoLayout>} />
                    <Route path="/dsgvo-anfragen" element={<LazyPageNoLayout><DsgvoRequests /></LazyPageNoLayout>} />
                    
                    {/* Debug route */}
                    <Route path="/debug" element={<LazyPage><Debug /></LazyPage>} />

                    {/* Hidden admin entry — not linked anywhere, noindex */}
                    <Route path="/control" element={<LazyPageNoLayout><Control /></LazyPageNoLayout>} />
                    
                    {/* Partner Routes */}
                    <Route path="/partner" element={<LazyPage><PartnerDashboard /></LazyPage>} />
                    <Route path="/partner/vouchers" element={<LazyPage><PartnerVouchers /></LazyPage>} />
                    <Route path="/partner/venues" element={<LazyPage><PartnerVenues /></LazyPage>} />
                    <Route path="/partner/reports" element={<LazyPage><PartnerReports /></LazyPage>} />
                    <Route path="/partner/qr-code" element={<LazyPage><PartnerQRCode /></LazyPage>} />
                    <Route path="/partner/qr-scanner" element={<LazyPage><PartnerQRCode defaultTab="scanner" /></LazyPage>} />
                    <Route path="/partner/network-map" element={<LazyPage><PartnerNetworkMap /></LazyPage>} />
                    <Route path="/partner/network" element={<LazyPage><PartnerNetworkMap /></LazyPage>} />
                    <Route path="/partner/profile" element={<LazyPage><PartnerProfile /></LazyPage>} />
                    <Route path="/partner/city-rankings" element={<LazyPage><PartnerCityRankings /></LazyPage>} />
                    <Route path="/partner/notifications" element={<LazyPage><PartnerNotifications /></LazyPage>} />
                    <Route path="/partner/venue-comparison" element={<LazyPage><PartnerVenueComparison /></LazyPage>} />
                    <Route path="/partner/onboarding" element={<LazyPage><PartnerOnboarding /></LazyPage>} />
                    <Route path="/partner/dehoga" element={<LazyPage><PartnerDehogaOnboarding /></LazyPage>} />
                    <Route path="/partner/terms" element={<LazyPage><PartnerTerms /></LazyPage>} />
                    <Route path="/partner/privacy" element={<LazyPage><PartnerPrivacy /></LazyPage>} />
                    <Route path="/partner/staff" element={<LazyPage><PartnerStaff /></LazyPage>} />
                    <Route path="/join-staff" element={<LazyPageNoLayout><JoinStaff /></LazyPageNoLayout>} />
                    <Route path="/join-group" element={<LazyPageNoLayout><JoinGroup /></LazyPageNoLayout>} />
                    <Route path="/b/:slug" element={<LazyPageNoLayout><SharedBoard /></LazyPageNoLayout>} />
                    <Route path="/d/:token" element={<LazyPageNoLayout><DateLink /></LazyPageNoLayout>} />
                    <Route path="/date-link/new" element={<LazyPage><DateLinkNew /></LazyPage>} />
                    
                    {/* Staff Routes */}
                    <Route path="/staff/scan" element={<LazyPageNoLayout><StaffScanner /></LazyPageNoLayout>} />
                    
                    {/* Admin Routes – protected by role check */}
                    <Route path="/admin" element={<LazyPage><AdminRouteGuard><AdminDashboard /></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/analytics" element={<LazyPage><AdminRouteGuard><AdminAnalytics /></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/users" element={<LazyPage><AdminRouteGuard><AdminPermissionGuard permission="canViewUsers"><AdminUsers /></AdminPermissionGuard></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/moderation" element={<LazyPage><AdminRouteGuard><AdminPermissionGuard permission="canModerate"><AdminModeration /></AdminPermissionGuard></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/health" element={<LazyPage><AdminRouteGuard><AdminPermissionGuard permission="canViewSystemHealth"><AdminSystemHealth /></AdminPermissionGuard></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/reports" element={<LazyPage><AdminRouteGuard><AdminPermissionGuard permission="canModerate"><AdminModeration /></AdminPermissionGuard></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/errors" element={<LazyPage><AdminRouteGuard><AdminPermissionGuard permission="canViewErrors"><AdminErrors /></AdminPermissionGuard></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/team" element={<LazyPage><AdminRouteGuard><AdminPermissionGuard permission="canManageTeam"><AdminTeam /></AdminPermissionGuard></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/venue-discovery" element={<LazyPage><AdminRouteGuard><AdminVenueDiscovery /></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/costs" element={<LazyPage><AdminRouteGuard><AdminPermissionGuard permission="canViewSystemHealth"><AdminCostMonitoring /></AdminPermissionGuard></AdminRouteGuard></LazyPage>} />
                    <Route path="/admin/mfa-setup" element={<LazyPage><AdminMfaSetup /></LazyPage>} />
                    <Route path="/admin/mfa-challenge" element={<LazyPage><AdminMfaChallenge /></LazyPage>} />
                    <Route path="/admin/audit-log" element={<LazyPage><AdminRouteGuard><AdminAuditLog /></AdminRouteGuard></LazyPage>} />
                    
                    {/* Demo routes */}
                    <Route path="/demo/ai-venue-card" element={<LazyPageNoLayout><AIVenueCardDemo /></LazyPageNoLayout>} />
                    <Route path="/demo/premium-design-system" element={<LazyPageNoLayout><PremiumDesignSystemDemo /></LazyPageNoLayout>} />
                    <Route path="/demo/rating" element={<LazyPageNoLayout><RatingDemo /></LazyPageNoLayout>} />
                    <Route path="/demo/venue-design-system" element={<LazyPageNoLayout><VenueDesignSystemDemo /></LazyPageNoLayout>} />
                    <Route path="/demo/modern-venue-design" element={<LazyPageNoLayout><ModernDesignSystemDemo /></LazyPageNoLayout>} />
                    <Route path="/shareholder-report" element={<LazyPageNoLayout><ShareholderReport /></LazyPageNoLayout>} />
                    <Route path="*" element={<LazyPageNoLayout><NotFound /></LazyPageNoLayout>} />
                  </Routes>
                </RoutedErrorBoundary>
              </NotificationSystem>
              </OnlineStatusProvider>
            </AppProvider>
          </AuthProvider>
        </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
