import React, { useState } from 'react';
import { api } from '../api';
import { SeverityPredictionResult } from '../types';
import { Sparkles, Gauge, Activity, AlertCircle, RefreshCw } from 'lucide-react';

export const SeverityView: React.FC = () => {
  const [title, setTitle] = useState('NullPointerException in org.apache.catalina.connector.Response.sendError');
  const [description, setDescription] = useState('Server throws NullPointerException during error page dispatch when response is already committed.');
  const [product, setProduct] = useState('Tomcat');
  const [component, setComponent] = useState('Connector');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SeverityPredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const samples = [
    {
      title: 'Deadlock between worker threads during shutdown',
      desc: 'Threads hang in synchronized block indefinitely, requiring SIGKILL.',
      product: 'Tomcat',
      component: 'Core',
      expected: 'Blocker'
    },
    {
      title: 'Crash on startup: NullPointerException in context initialization',
      desc: 'Container fails to start with null pointer in XML config loader.',
      product: 'Tomcat',
      component: 'Catalina',
      expected: 'Critical'
    },
    {
      title: 'SocketAppender drops logs when queue is full',
      desc: 'Logging events are silently dropped without error message.',
      product: 'Log4j',
      component: 'Appender',
      expected: 'Major'
    },
    {
      title: 'Minor typo in CLI help text for --config parameter',
      desc: 'Spelling mistake in parameter usage description.',
      product: 'Apache',
      component: 'Docs',
      expected: 'Trivial'
    }
  ];

  const handlePredict = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.predictSeverity(title, description, product, component);
      setResult(res);
    } catch (err: any) {
      setError(err.message || 'Inference error');
    } finally {
      setLoading(false);
    }
  };

  const applySample = (s: typeof samples[0]) => {
    setTitle(s.title);
    setDescription(s.desc);
    setProduct(s.product);
    setComponent(s.component);
    setResult(null);
  };

  const sevColors: Record<string, string> = {
    blocker: 'text-rose-600 bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800',
    critical: 'text-red-500 bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800',
    major: 'text-amber-500 bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800',
    normal: 'text-blue-500 bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800',
    minor: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800',
    trivial: 'text-slate-500 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">AI Severity Classification Lab</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Real-time multi-class defect classification (Blocker, Critical, Major, Normal, Minor, Trivial) powered by calibrated neural embeddings.
        </p>
      </div>

      {/* Preset Templates */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Quick Test Scenarios:</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {samples.map((s, idx) => (
            <button
              key={idx}
              onClick={() => applySample(s)}
              className="p-2.5 text-left bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl hover:border-blue-500 transition text-xs shadow-sm"
            >
              <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{s.expected}</div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">{s.title}</div>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handlePredict} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
            Bug Summary / Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Product
            </label>
            <input
              type="text"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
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
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
            Description / Context
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={loading || !title.trim()}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition shadow-lg shadow-blue-600/30 disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{loading ? 'Executing Neural Inference...' : 'Predict Defect Severity'}</span>
          </button>
        </div>
      </form>

      {/* Results Display */}
      {result && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-6 shadow-sm space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-700 gap-4">
            <div>
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Forecasted Severity</span>
              <div className="flex items-center gap-3 mt-1">
                <span className={`px-4 py-1.5 rounded-xl border text-xl font-bold uppercase ${sevColors[result.predicted_severity] || 'bg-slate-500 text-white'}`}>
                  {result.predicted_severity}
                </span>
                <span className="text-sm font-medium text-slate-500">
                  Confidence: <strong className="text-slate-800 dark:text-slate-200">{(result.confidence * 100).toFixed(1)}%</strong>
                </span>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="text-right">
                <span className="text-xs text-slate-400 block">Triage Tier</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{result.triage_tier}</span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block">Inference Latency</span>
                <span className="text-sm font-bold text-emerald-500">{result.inference_time_ms} ms</span>
              </div>
            </div>
          </div>

          {/* Probability Distribution Bars */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Posterior Probability Distribution
            </h3>
            <div className="space-y-3">
              {result.class_probabilities.map((item) => (
                <div key={item.severity} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="capitalize text-slate-700 dark:text-slate-300">{item.severity}</span>
                    <span className="text-slate-500">{(item.probability * 100).toFixed(2)}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.max(item.probability * 100, 2)}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.severity === result.predicted_severity ? 'bg-blue-600' : 'bg-slate-400 dark:bg-slate-500'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-700 flex justify-between">
            <span>Model: {result.model_version}</span>
            <span>Zero Target Leakage Guaranteed</span>
          </div>
        </div>
      )}
    </div>
  );
};
