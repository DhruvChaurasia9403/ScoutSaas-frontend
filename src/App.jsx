import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SessionProvider, useSession } from './context/SessionContext';
import { ThemeProvider } from './context/ThemeContext';
import ThemeToggle from './components/ui/ThemeToggle';
import BrandMark from './components/ui/BrandMark';
import Sidebar from './components/layout/Sidebar';
import NotificationBell from './components/layout/NotificationBell';
import LeadEnginePage from './pages/LeadEnginePage';
import PipelinePage from './pages/PipelinePage';
import SavedLeadsPage from './pages/SavedLeadsPage';
import OutboundInboxPage from './pages/OutboundInboxPage';
import AnalyticsPage from './pages/AnalyticsPage';
import PerformancePage from './pages/PerformancePage';
import AdminPage from './pages/AdminPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import AuthCallback from './pages/AuthCallback';
import PublicProposalPage from './pages/PublicProposalPage';
import AcceptInvitePage from './pages/AcceptInvitePage';
import ReportProblem from './components/support/ReportProblem';
import RenewalBanner from './components/billing/RenewalBanner';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import GuidePage from './pages/GuidePage';

function FullScreenLoader() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-background text-outline">
      <span className="material-symbols-outlined text-[40px] animate-spin text-primary">progress_activity</span>
    </div>
  );
}

// Client-side admin guard. The backend is the real security boundary (every /admin
// endpoint enforces the ADMIN role from the signed JWT); this just keeps non-admins
// from ever seeing the console shell. Non-admins are bounced home.
function RequireAdmin({ children }) {
  const { user } = useSession();
  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
}

function AppShell() {
  // The sidebar is a permanent rail on lg+, and a slide-in drawer on mobile.
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  // Close the drawer whenever the route changes (e.g. a nav tap on mobile).
  const closeNav = () => setNavOpen(false);

  // A signed-out invitee who just authenticated: resume the pending team invite.
  useEffect(() => {
    let pending = null;
    try { pending = sessionStorage.getItem('veloraa_pending_invite'); } catch { /* ignore */ }
    if (pending) navigate(`/accept-invite?token=${encodeURIComponent(pending)}`, { replace: true });
  }, [navigate]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-background text-on-surface">
      <Sidebar open={navOpen} onClose={closeNav} />

      {/* Mobile-only backdrop behind the open drawer */}
      {navOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={closeNav}
          aria-hidden="true"
        />
      )}

      <div className="flex flex-col h-screen lg:ml-[264px]">
        {/* Mobile top bar with the menu toggle (hidden on lg, where the rail is always visible) */}
        <header className="lg:hidden flex items-center gap-3 h-14 px-3 border-b border-outline-variant bg-surface/95 backdrop-blur-sm shrink-0 z-30">
          <button
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation menu"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high active:scale-95 transition"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="flex items-center gap-2">
            <BrandMark size={28} className="rounded-lg" />
            <span className="text-[15px] font-extrabold tracking-tight">ScoutSaaS</span>
          </div>
          <div className="ml-auto flex items-center gap-0.5">
            <NotificationBell />
            <ThemeToggle />
          </div>
        </header>

        <RenewalBanner />

        <main className="flex-1 flex overflow-hidden min-h-0">
          <Routes location={location}>
            <Route path="/" element={<LeadEnginePage />} />
            <Route path="/pipeline" element={<PipelinePage />} />
            <Route path="/saved" element={<SavedLeadsPage />} />
            <Route path="/inbox" element={<OutboundInboxPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/performance" element={<PerformancePage />} />
            <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <ReportProblem />
    </div>
  );
}

// Decides between the loading spinner, the login screen, and the authenticated app.
function Gate() {
  const { status } = useSession();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'anonymous') return <LoginPage />;
  return <AppShell />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/p/:token" element={<PublicProposalPage />} />
          {/* Team-invite link — handles both signed-in (accept) and signed-out (prompt) states. */}
          <Route path="/accept-invite" element={<AcceptInvitePage />} />
          {/* Reachable from emailed links, regardless of session. */}
          {/* Public auth pages reachable from emailed links, regardless of session. */}
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="/*" element={<Gate />} />
        </Routes>
      </SessionProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
