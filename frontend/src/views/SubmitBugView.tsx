import React, { useState } from 'react';
import { api } from '../api';
import { Bug, SeverityPredictionResult, DuplicateCheckResult } from '../types';
import { Bug as BugIcon, Sparkles, AlertTriangle, Copy, CheckCircle2, ArrowRight } from 'lucide-react';

interface SubmitBugViewProps {
  onSuccess?: (bug: Bug) => void;
  onNavigate?: (view: string) => void;
}

export const SubmitBugView: React.FC<SubmitBugViewProps> = ({ onSuccess, onNavigate }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [product, setProduct] = useState('Tomcat');
  const [component, setComponent] = useState('Core');
  const [version, setVersion] = useState('2.4.1');
  const [priority, setPriority] = useState('P3');
  const [manualSeverity, setManualSeverity] = useState('');

  // AI Live Previews
  const [predicting, setPredicting] = useState(false);
  const [prediction, setPrediction] = useState<SeverityPredictionResult | null>(null);
  const [dupResult, setDupResult] = useState<DuplicateCheckResult | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittedBug, setSubmittedBug] = useState<Bug | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRunAiPreview = async () => {
    if (!title.trim()) return;
    setPredicting(true);
    setError(null);
    try {
      const [sev, dup] = await Promise.all([
        api.predictSeverity(title, description, product, component),
        api.detectDuplicates(title, description, product, component, 3)
      ]);
      setPrediction(sev);
      setDupResult(dup);
    } catch (err: any) {
      setError(err.message || 'AI preview failed');
    } finally {
      setPredicting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const bug = await api.submitBug({
        title,
        description,
        product,
        component,
        version,
        priority,
        severity: manualSeverity || undefined,
      });
      setSubmittedBug(bug);
      onSuccess?.(bug);
    } catch (err: any) {
      setError(err.message || 'Failed to submit bug report');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setPrediction(null);
    setDupResult(null);
    setSubmittedBug(null);
  };

  if (submittedBug) {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-8 shadow-sm text-center">
        <div className="w-14 h-14 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Bug Report Ingested Successfully!</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Registered as <strong className="text-slate-700 dark:text-slate-200">Bug #{submittedBug.id}</strong> in product <strong className="text-slate-700 dark:text-slate-200">{submittedBug.product}</strong>.
        </p>

        <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 text-left space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Predicted Severity:</span>
            <span className="font-semibold uppercase text-blue-600 dark:text-blue-400">{submittedBug.severity}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Duplicate Check:</span>
            <span className={submittedBug.is_duplicate ? 'text-amber-500 font-semibold' : 'text-emerald-500 font-semibold'}>
              {submittedBug.is_duplicate ? `Duplicate of Bug #${submittedBug.duplicate_of}` : 'Unique Issue (No Duplicate)'}
            </span>
          </div>
        </div>

        <div className="mt-8 flex justify-center gap-3">
          <button
            onClick={handleReset}
            className="px-4 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-xl text-sm font-medium transition"
          >
            Submit Another Bug
          </button>
          <button
            onClick={() => onNavigate?.('doctor')}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open in AI Bug Doctor</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Submit New Defect Report</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Automated classification, duplicate check, and instant diagnosis will be executed upon submission.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Bug Summary / Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. NullPointerException in org.apache.catalina.core.StandardWrapper.allocate"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Target Product
              </label>
              <input
                type="text"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                placeholder="Tomcat, Log4j, HTTP Server"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Component
              </label>
              <input
                type="text"
                value={component}
                onChange={(e) => setComponent(e.target.value)}
                placeholder="Core, Layout, Appender"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Software Version
              </label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="2.4.1"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Detailed Description & Stack Trace
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide steps to reproduce, environment conditions, or exception stack traces..."
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="P1">P1 - Highest</option>
                <option value="P2">P2 - High</option>
                <option value="P3">P3 - Normal</option>
                <option value="P4">P4 - Low</option>
                <option value="P5">P5 - Lowest</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Manual Severity Override (Optional)
              </label>
              <select
                value={manualSeverity}
                onChange={(e) => setManualSeverity(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">Auto-predict with AI (Recommended)</option>
                <option value="blocker">Blocker</option>
                <option value="critical">Critical</option>
                <option value="major">Major</option>
                <option value="normal">Normal</option>
                <option value="minor">Minor</option>
                <option value="trivial">Trivial</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={handleRunAiPreview}
              disabled={predicting || !title.trim()}
              title={!title.trim() ? 'Enter a bug summary first' : undefined}
              className="text-action text-xs text-blue-600 dark:text-blue-400 hover:text-blue-500 font-medium flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{predicting ? 'Analyzing...' : 'Run Live AI Triage Preview'}</span>
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              title={!title.trim() ? 'Enter a bug summary to enable submission' : undefined}
              className="primary-action px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition shadow-lg shadow-blue-600/30 disabled:opacity-50"
            >
              {submitting ? 'Submitting Defect...' : 'Register Bug Report'}
            </button>
          </div>
        </div>
      </form>

      {/* Live AI Previews */}
      {(prediction || dupResult) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
          {prediction && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Severity Forecast</h3>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold uppercase text-blue-600 dark:text-blue-400">
                  {prediction.predicted_severity}
                </span>
                <span className="text-xs text-slate-500">
                  ({(prediction.confidence * 100).toFixed(1)}% confidence)
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500">
                Tier: <span className="font-semibold text-slate-700 dark:text-slate-300">{prediction.triage_tier}</span> · Latency: {prediction.inference_time_ms} ms
              </div>
            </div>
          )}

          {dupResult && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Copy className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Duplicate Detection</h3>
              </div>
              {dupResult.is_duplicate && dupResult.top_candidate ? (
                <div>
                  <div className="text-xs font-semibold text-amber-500 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Potential Duplicate of Bug #{dupResult.top_candidate.bug_id}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 truncate">
                    "{dupResult.top_candidate.title}"
                  </p>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Match Confidence: {dupResult.top_candidate.reranker_confidence}%
                  </div>
                </div>
              ) : (
                <div className="text-xs text-emerald-500 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>No existing duplicates detected in corpus</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
