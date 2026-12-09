import { HashRouter, Navigate, Routes, Route } from 'react-router-dom'
import { LocaleProvider } from './i18n/LocaleProvider'
import { SessionProvider } from './services/SessionProvider'
import { AppLayout } from './components/AppLayout'
import HomePage from './pages/HomePage'
import { SessionPage } from './pages/SessionPage'
import { SummaryPage } from './pages/SummaryPage'
import { HistoryPage } from './pages/HistoryPage'
import { ProgressPage } from './pages/ProgressPage'
import { ProfilePage } from './pages/ProfilePage'
import ProgramsPage from './pages/ProgramsPage'
import ProgramDetailPage from './pages/ProgramDetailPage'

export default function App() {
  return (
    <LocaleProvider>
      <SessionProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="programs" element={<ProgramsPage />} />
              <Route path="programs/:programId" element={<ProgramDetailPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="progress" element={<ProgressPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            <Route path="session" element={<SessionPage />} />
            <Route path="summary" element={<SummaryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </SessionProvider>
    </LocaleProvider>
  )
}
