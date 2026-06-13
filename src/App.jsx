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

function FullScreenLoader() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-background text-outline">
      <span className="material-symbols-outlined text-[40px] animate-spin text-primary">progress_activity</span>
    </div>
  );
}

function AppShell() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-on-surface">
      <Sidebar />
      <main className="ml-[260px] flex-1 flex overflow-hidden">
        <Routes>
          <Route path="/" element={<LeadEnginePage />} />
          <Route path="/inbox" element={<OutboundInboxPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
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
          <Route path="/*" element={<Gate />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  );
}
