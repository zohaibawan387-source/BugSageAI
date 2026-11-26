import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart,
  ShieldCheck,
  Clock,
  Layers,
  FileCheck2,
  RefreshCw,
  Cpu,
  Target
} from 'lucide-react';
import { api } from '../api';
import { DashboardMetrics } from '../types';

export const AnalyticsView: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [trends, setTrends] = useState<{ top_products: any[]; top_components: any[] }>({
    top_products: [],
    top_components: []
  });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dash, tr] = await Promise.all([
        api.getDashboard(),
        api.getTrends()
      ]);
      setMetrics(dash);
      setTrends(tr);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalBugs = metrics?.total_bugs || 0;
  const sevDist = metrics?.severity_distribution || {};
  const statusDist = metrics?.status_distribution || {};

  const sevColors: Record<string, string> = {
    blocker: '#dc2626',
    critical: '#ea580c',
    major: '#f59e0b',
    normal: '#2563eb',
    minor: '#64748b',
    trivial: '#a1a1aa'
  };

  const statusColors: Record<string, string> = {
    NEW: '#0284c7',
    ASSIGNED: '#4f46e5',
    IN_PROGRESS: '#d97706',
    RESOLVED: '#059669',
    CLOSED: '#475569'
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
            <TrendingUp className="w-5 h-5" />
            <span>OPERATIONAL INTELLIGENCE & TELEMETRY</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">Analytics & Trends</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time repository statistics, severity distributions, component hot-spots, and automated triage ROI.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Top Level KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Defect Volume</span>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
            {totalBugs.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Empirical Apache / Bugzilla records</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Duplicate Triage Rate</span>
            <FileCheck2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
            {metrics ? ((metrics.duplicates_detected / (metrics.total_bugs || 1)) * 100).toFixed(1) : 0}%
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics?.duplicates_detected || 0} duplicates intercepted before review
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Engineer Time Saved</span>
            <Clock className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
            {((metrics?.duplicates_detected || 0) * 1.5).toFixed(0)}h
          </div>
          <p className="text-[11px] text-slate-500 mt-1">~1.5 hours saved per duplicate filtered</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Model Accuracy</span>
            <Target className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
            91.0%
          </div>
          <p className="text-[11px] text-slate-500 mt-1">90.65% F1-score across verified test split</p>
        </div>
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Severity Distribution */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-500" />
              <span>Severity Tier Breakdown</span>
            </div>
            <span className="text-xs text-slate-400 font-mono">6 Distinct Classes</span>
          </div>

          <div className="space-y-3">
            {['blocker', 'critical', 'major', 'normal', 'minor', 'trivial'].map((sev) => {
              const count = sevDist[sev] || 0;
              const pct = totalBugs > 0 ? (count / totalBugs) * 100 : 0;
              return (
                <div key={sev} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="capitalize text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: sevColors[sev] }}
                      />
                      {sev}
                    </span>
                    <span className="text-slate-500 font-mono">
                      {count.toLocaleString()} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: sevColors[sev]
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status Distribution */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-500" />
              <span>Lifecycle Status Distribution</span>
            </div>
            <span className="text-xs text-slate-400 font-mono">Resolution Pipeline</span>
          </div>

          <div className="space-y-3">
            {['NEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((status) => {
              const count = statusDist[status] || 0;
              const pct = totalBugs > 0 ? (count / totalBugs) * 100 : 0;
              return (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: statusColors[status] }}
                      />
                      {status}
                    </span>
                    <span className="text-slate-500 font-mono">
                      {count.toLocaleString()} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: statusColors[status]
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Component & Product Rankings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Layers className="w-4 h-4 text-indigo-500" />
            <span>Top Defect Products</span>
          </div>

          <div className="space-y-2.5">
            {trends.top_products?.length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center">No product data available</div>
            ) : (
              trends.top_products.map((p, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{p.product || 'Unspecified product'}</span>
                  </div>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                    {p.count} defects
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Components */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Cpu className="w-4 h-4 text-emerald-500" />
            <span>Top Component Hot-Spots</span>
          </div>

          <div className="space-y-2.5">
            {trends.top_components?.length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center">No component data available</div>
            ) : (
              trends.top_components.map((c, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{c.component || 'Unspecified component'}</span>
                  </div>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                    {c.count} defects
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
