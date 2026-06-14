import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SessionProvider, useSession } from './context/SessionContext';
import Sidebar from './components/layout/Sidebar';
import LeadEnginePage from './pages/LeadEnginePage';
import OutboundInboxPage from './pages/OutboundInboxPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminPage from './pages/AdminPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import AuthCallback from './pages/AuthCallback';
import PublicProposalPage from './pages/PublicProposalPage';
import ReportProblem from './components/support/ReportProblem';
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
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-on-surface">
      <Sidebar />
      <main className="ml-[264px] flex-1 flex overflow-hidden">
        <Routes>
          <Route path="/" element={<LeadEnginePage />} />
          <Route path="/inbox" element={<OutboundInboxPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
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
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/p/:token" element={<PublicProposalPage />} />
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
  );
}
