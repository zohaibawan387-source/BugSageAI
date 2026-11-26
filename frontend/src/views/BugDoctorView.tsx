import React, { useState } from 'react';
import {
  Stethoscope,
  Sparkles,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  FileCode,
  Wrench,
  ThumbsUp,
  History,
  Info,
  Clock,
  ArrowRight
} from 'lucide-react';
import { api } from '../api';
import { DoctorDiagnosisResult, HistoricalFix } from '../types';

export const BugDoctorView: React.FC = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [product, setProduct] = useState('Apache HTTP Server');
  const [component, setComponent] = useState('Core');
  const [topK, setTopK] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DoctorDiagnosisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Human confirmation state
  const [confirmingBugId, setConfirmingBugId] = useState<number | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [confirmSuccess, setConfirmSuccess] = useState<string | null>(null);

  const sampleScenarios = [
    {
      label: 'Memory Leak in Pool',
      title: 'Memory leak in apr_pool_clear during high concurrency request handling',
      description: 'Under sustained 10k req/s load, memory consumption steadily climbs without freeing subpools. Valgrind reports unreleased chunks in apr_pools.c allocator.',
      product: 'Apache HTTP Server',
      component: 'Core'
    },
    {
      label: 'NullPointerException on Dispatch',
      title: 'NullPointerException in RequestDispatcher when forwarding to error page',
      description: 'Invoking servlet forward() on closed output stream throws unhandled NPE at org.apache.catalina.core.ApplicationDispatcher.invoke(ApplicationDispatcher.java:623).',
      product: 'Tomcat 9',
      component: 'Catalina'
    },
    {
      label: 'SSL Handshake Timeout',
      title: 'SSL handshake hangs indefinitely when TLS client renegotiation occurs',
      description: 'Clients initiating re-handshake block connection worker threads indefinitely. Socket timeout setting is ignored by mod_ssl.',
      product: 'Apache HTTP Server',
      component: 'mod_ssl'
    },
    {
      label: 'Deadlock in Worker Threads',
      title: 'Worker MPM thread deadlock during graceful restart under active load',
      description: 'SIGWINCH signal handler acquires ap_mpm_pod mutex which is already held by worker thread waiting for child process exit.',
      product: 'Apache HTTP Server',
      component: 'MPM Worker'
    }
  ];

  const loadScenario = (s: typeof sampleScenarios[0]) => {
    setTitle(s.title);
    setDescription(s.description);
    setProduct(s.product);
    setComponent(s.component);
    setResult(null);
    setError(null);
    setConfirmSuccess(null);
  };

  const handleDiagnose = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a bug summary or title.');
      return;
    }

    setLoading(true);
    setError(null);
    setConfirmSuccess(null);

    try {
      const res = await api.diagnoseBug(title, description, product, component, topK);
      setResult(res);
      if (res.verified_historical_fixes?.length > 0) {
        setConfirmingBugId(res.verified_historical_fixes[0].historical_bug_id);
      }
    } catch (err: any) {
      setError(err.message || 'Diagnosis failed. Ensure the backend server is reachable.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSolution = async (confirmed: boolean) => {
    if (!confirmingBugId) return;
    try {
      await api.confirmSolution(confirmingBugId, confirmed, resolutionNotes);
      setConfirmSuccess(
        confirmed
          ? `Successfully confirmed fix from Bug #${confirmingBugId}! Recorded to Human Feedback knowledge base.`
          : `Marked solution as rejected. Human evaluation saved.`
      );
      setResolutionNotes('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit human confirmation.');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
            <Stethoscope className="w-5 h-5" />
            <span>RAG-POWERED DEBUGGING ASSISTANT</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">AI Bug Doctor</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Intelligent root cause analysis, troubleshooting workflows, and real verified historical bug fixes from Bugzilla.
          </p>
        </div>

        <div className="doctor-status flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 rounded-xl text-xs font-medium text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Real RAG & Verified Apache Corpus Active</span>
        </div>
      </div>

      {/* Quick Test Scenarios */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span>Quick Benchmark Scenarios</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {sampleScenarios.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => loadScenario(s)}
              className="text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/60 transition group"
            >
              <div className="font-medium text-xs text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                {s.label}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {s.product} - {s.component}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Input Form */}
      <form onSubmit={handleDiagnose} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Bug Summary / Error Message *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Worker MPM thread deadlock during graceful restart under active load"
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Detailed Trace / Symptoms / Logs (Optional)
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Paste stack traces, valgrind reports, or steps that trigger the condition..."
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Product
            </label>
            <input
              type="text"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Component
            </label>
            <input
              type="text"
              value={component}
              onChange={(e) => setComponent(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Retrieval Top-K
            </label>
            <select
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value={3}>Top 3 candidates</option>
              <option value={5}>Top 5 candidates (Default)</option>
              <option value={8}>Top 8 candidates</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-sm font-semibold shadow-sm transition"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Consulting AI Doctor & Scanning Corpus...</span>
              </>
            ) : (
              <>
                <Stethoscope className="w-4 h-4" />
                <span>Consult AI Bug Doctor</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Diagnosis Results Section */}
      {result && (
        <div className="space-y-6 animate-fadeIn">
          {/* Diagnostic Category Banner */}
          <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-blue-500/10 border border-indigo-200 dark:border-indigo-800/50 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wider font-semibold text-indigo-700 dark:text-indigo-300">
                AI Category Diagnostic
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {result.suggested_category}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Contextual classifier mapped input symptoms against verified bug patterns.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Evidence Retrieved: <strong>{result.verified_historical_fixes?.length || 0}</strong> historical fixes</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Root Cause Hypotheses */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <span>Root-Cause Hypotheses</span>
              </div>
              <ul className="space-y-2.5">
                {result.root_cause_suggestions?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-200/60 dark:border-slate-800">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended Troubleshooting Steps */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
                <Wrench className="w-4 h-4 text-indigo-500" />
                <span>Recommended Troubleshooting Steps</span>
              </div>
              <ol className="space-y-2.5">
                {result.troubleshooting_steps?.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-200/60 dark:border-slate-800">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Verified Historical Resolutions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                <History className="w-4 h-4 text-emerald-500" />
                <span>Empirical Historical Resolutions (Bugzilla Zenodo 400614)</span>
              </div>
              <span className="text-[11px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                Strict Zero-Fabrication RAG
              </span>
            </div>

            {result.verified_historical_fixes?.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No verified historical fixes found above the similarity threshold for this specific query.
              </p>
            ) : (
              <div className="space-y-3">
                {result.verified_historical_fixes.map((fix: HistoricalFix, idx: number) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-indigo-400 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 rounded text-[11px] font-mono font-semibold">
                          Bug #{fix.historical_bug_id}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {fix.product} &bull; {fix.component}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 font-mono">
                          Sim: {(Number(fix.similarity) * 100).toFixed(1)}%
                        </span>
                        <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 rounded text-[10px] font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          VERIFIED FIX
                        </span>
                      </div>
                    </div>

                    <div className="text-xs font-medium text-slate-900 dark:text-white mb-1.5">
                      {fix.historical_title}
                    </div>

                    <div className="bg-white dark:bg-slate-900/80 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 font-mono">
                      <span className="text-indigo-600 dark:text-indigo-400 font-sans font-semibold text-[11px] block mb-0.5">
                        Historical Patch / Resolution:
                      </span>
                      {fix.fix_summary}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Human Confirmation Section */}
          <div className="bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 font-semibold text-sm text-indigo-900 dark:text-indigo-300">
              <ThumbsUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Human-in-the-Loop Fix Confirmation</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Confirm whether the suggested resolution or historical patch solves the issue. Confirmed resolutions are indexed for future team queries without retraining production models automatically.
            </p>

            {confirmSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{confirmSuccess}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Developer Resolution Notes / PR Reference:
                </label>
                <input
                  type="text"
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="e.g. Applied commit 8f2a1b - validated with unit test TestPoolLeak.java"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleConfirmSolution(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium transition"
                >
                  Reject Suggestion
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmSolution(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm Verified Solution</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
