import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Upload,
  Gauge,
  Copy,
  CheckSquare,
  Stethoscope,
  ListTodo,
  TrendingUp,
  UserCheck,
  Award,
  Download,
  Sliders,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Activity,
  User as UserIcon
} from 'lucide-react';
import { api, getAuthToken, clearAuthToken } from './api';
import { User, SystemHealth } from './types';

// Views
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { SubmitBugView } from './views/SubmitBugView';
import { CSVUploadView } from './views/CSVUploadView';
import { SeverityView } from './views/SeverityView';
import { DuplicateView } from './views/DuplicateView';
import { DuplicateReviewView } from './views/DuplicateReviewView';
import { BugDoctorView } from './views/BugDoctorView';
import { BugManagementView } from './views/BugManagementView';
import { AnalyticsView } from './views/AnalyticsView';
import { FeedbackView } from './views/FeedbackView';
import { ModelPerformanceView } from './views/ModelPerformanceView';
import { ExportReportsView } from './views/ExportReportsView';
import { AdminSettingsView } from './views/AdminSettingsView';

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [viewData, setViewData] = useState<any>(null);
  const mainContentRef = useRef<HTMLElement | null>(null);

  // Check login on mount
  useEffect(() => {
    const token = getAuthToken();
    const storedUser = localStorage.getItem('bugsage_user');
    if (token && storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch {
        // Fallback
      }
    }

    // Health ping
    api.getHealth()
      .then(setHealth)
      .catch((err) => console.warn('Health check warning:', err.message));
  }, []);

  const handleLogout = () => {
    clearAuthToken();
    setCurrentUser(null);
    setCurrentView('dashboard');
  };

  const navigate = (view: string, data?: any) => {
    setViewData(data || null);
    setCurrentView(view);
    setMobileMenuOpen(false);
    mainContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // If user is explicitly visiting login or not logged in and wants auth-only views
  if (!currentUser && currentView === 'login') {
    return <LoginView onLoginSuccess={(u) => { setCurrentUser(u); setCurrentView('dashboard'); }} />;
  }

  // Navigation Items
  const navSections = [
    {
      title: 'OVERVIEW',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'analytics', label: 'Analytics & Trends', icon: TrendingUp },
        { id: 'performance', label: 'Model Benchmarks', icon: Award }
      ]
    },
    {
      title: 'AI TRIAGE & DETECTION',
      items: [
        { id: 'severity', label: 'Severity Classification', icon: Gauge },
        { id: 'duplicates', label: 'Duplicate Detection', icon: Copy },
        { id: 'duplicate-review', label: 'Duplicate Review Queue', icon: CheckSquare },
        { id: 'doctor', label: 'AI Bug Doctor (RAG)', icon: Stethoscope }
      ]
    },
    {
      title: 'BUG OPERATIONS',
      items: [
        { id: 'submit-bug', label: 'Submit Bug', icon: PlusCircle },
        { id: 'csv-upload', label: 'CSV Batch Ingestion', icon: Upload },
        { id: 'bugs', label: 'Bug Management', icon: ListTodo },
        { id: 'export', label: 'Export Reports', icon: Download }
      ]
    },
    {
      title: 'SYSTEM & AUDIT',
      items: [
        { id: 'feedback', label: 'Human-in-the-Loop', icon: UserCheck },
        { id: 'settings', label: 'Admin Settings', icon: Sliders }
      ]
    }
  ];

  return (
    <div className="h-screen overflow-hidden flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 h-screen sticky top-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shrink-0">
        {/* Brand */}
        <div className="brand-lockup brand-lockup--sidebar p-5 border-b border-slate-200 dark:border-slate-800">
          <img
            src="/bugsage-logo-exact.svg"
            alt="BugSage AI — Intelligent Bug Triage Assistant"
            className="brand-lockup__art"
          />
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-6">
          {navSections.map((sec, idx) => (
            <div key={idx} className="space-y-1">
              <div className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                {sec.title}
              </div>
              {sec.items.map((item) => {
                const Icon = item.icon;
                const active = currentView === item.id;
                return (
                  <button
  key={item.id}
  onClick={() => navigate(item.id)}
  className={`nav-item ${active ? 'is-active' : ''}`}
  
>
  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
  <span>{item.label}</span>
</button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer System Health */}
        <div className="health-footer p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-slate-400 font-medium">Inference Engine</span>
            <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              91.0% F1 Active
            </span>
          </div>
          <div className="text-[10px] text-slate-400 font-mono">
            {health?.faiss_total_vectors || 5000} vectors &bull; CPU &lt; 20ms
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="app-header h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="dataset-chip px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono text-[11px] font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Empirical Zenodo 400614
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-slate-400">Production Mode</span>
            </div>
          </div>

          {/* User Profile / Quick Actions */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-right">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {currentUser.name}
                    </div>
                    <div className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 uppercase">
                      {currentUser.role}
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs border border-indigo-200 dark:border-indigo-800">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentView('login')}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition"
                >
                  Sign In / Demo
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-xl">
            {navSections.map((sec, idx) => (
              <div key={idx} className="space-y-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {sec.title}
                </div>
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold ${
                        currentView === item.id
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* Page Main View Container */}
        <main ref={mainContentRef} className="flex-1 min-h-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {currentView === 'dashboard' && <DashboardView onNavigate={navigate} />}
          {currentView === 'submit-bug' && <SubmitBugView onNavigate={navigate} />}
          {currentView === 'csv-upload' && <CSVUploadView onNavigate={navigate} />}
          {currentView === 'severity' && <SeverityView />}
          {currentView === 'duplicates' && <DuplicateView onNavigate={navigate} />}
          {currentView === 'duplicate-review' && <DuplicateReviewView />}
          {currentView === 'doctor' && <BugDoctorView />}
          {currentView === 'bugs' && <BugManagementView onNavigate={navigate} />}
          {currentView === 'analytics' && <AnalyticsView />}
          {currentView === 'feedback' && <FeedbackView />}
          {currentView === 'performance' && <ModelPerformanceView />}
          {currentView === 'export' && <ExportReportsView />}
          {currentView === 'settings' && <AdminSettingsView />}
          {currentView === 'login' && (
            <LoginView
              onLoginSuccess={(u) => {
                setCurrentUser(u);
                setCurrentView('dashboard');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
};
export default App;
