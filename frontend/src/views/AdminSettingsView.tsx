import React, { useState, useEffect } from 'react';
import {
  Sliders,
  ShieldAlert,
  Server,
  Database,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Cpu,
  Save,
  PlusCircle,
  Activity,
  Layers
} from 'lucide-react';
import { api } from '../api';
import { SystemHealth } from '../types';

export const AdminSettingsView: React.FC = () => {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  // Settings
  const [threshold, setThreshold] = useState(0.75);
  const [topK, setTopK] = useState(5);
  const [activeModel, setActiveModel] = useState('severity-dense-v1.0.0');
  const [protectHumanOverrides, setProtectHumanOverrides] = useState(true);
  const [cacheEmbeddings, setCacheEmbeddings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Seed sample data state
  const [seeding, setSeeding] = useState(false);

  const fetchHealth = async () => {
    setHealthLoading(true);
    try {
      const h = await api.getHealth();
      setHealth(h);
    } catch (err: any) {
      console.error('Failed to get health', err);
    } finally {
      setHealthLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const s = await api.getSettings();
      if (s) {
        if (s.duplicate_threshold !== undefined) setThreshold(s.duplicate_threshold);
        if (s.retrieval_top_k !== undefined) setTopK(s.retrieval_top_k);
        if (s.active_severity_model) setActiveModel(s.active_severity_model);
      }
    } catch (err) {
      // Defaults kept
    }
  };

  useEffect(() => {
    fetchHealth();
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setMessage(null);
    try {
      await api.updateSettings({
        duplicate_threshold: threshold,
        retrieval_top_k: topK,
        active_severity_model: activeModel,
        protect_human_overrides: protectHumanOverrides,
        cache_embeddings: cacheEmbeddings
      });
      setMessage({ text: 'Application settings successfully saved and applied.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: `Failed to save: ${err.message}`, type: 'error' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSeedData = async () => {
    if (!window.confirm('Seed 25 additional empirical Apache bugs into database?')) return;
    setSeeding(true);
    setMessage(null);
    try {
      const res = await api.seedData(25);
      setMessage({
        text: `Successfully seeded ${res.inserted_count || 25} empirical bugs into database!`,
        type: 'success'
      });
      fetchHealth();
    } catch (err: any) {
      setMessage({ text: `Seeding error: ${err.message}`, type: 'error' });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
            <Sliders className="w-5 h-5" />
            <span>SYSTEM GOVERNANCE & TELEMETRY</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Admin & System Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Control similarity thresholds, configure active inference models, monitor services, and seed test data.
          </p>
        </div>

        <button
          onClick={fetchHealth}
          className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
          <span>Ping Services</span>
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Live System Diagnostics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Backend Status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>FastAPI Backend</span>
            <Server className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              {health?.status === 'HEALTHY' ? 'OPERATIONAL' : 'ONLINE'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            Version {health?.app_version || '1.0.0'}
          </div>
        </div>

        {/* Database Status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>Database Backend</span>
            <Database className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                health?.database_connected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              {health?.database_type || 'Embedded Mongo'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            {health?.database_connected ? 'Connected & Indexed' : 'Fallback active'}
          </div>
        </div>

        {/* FAISS Vector Index */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>FAISS Index</span>
            <Activity className="w-4 h-4 text-purple-500" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                health?.faiss_index_loaded ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              {health?.faiss_total_vectors ? `${health.faiss_total_vectors.toLocaleString()} Vectors` : 'Loaded'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            Cosine IndexFlatIP
          </div>
        </div>

        {/* ML Inference Engine */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>Inference Models</span>
            <Cpu className="w-4 h-4 text-sky-500" />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              CPU Engine Ready
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            MiniLM-L6-v2 + Classifier
          </div>
        </div>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSaveSettings} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Model Hyperparameters & Inference Thresholds
          </h2>
          <p className="text-xs text-slate-500">
            Fine-tune sensitivity for automated duplicate filtering and vector similarity cutoffs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Duplicate Threshold Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Duplicate Reranker Confidence Threshold
              </label>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded">
                {(threshold * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min="0.50"
              max="0.95"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <p className="text-[11px] text-slate-400">
              Matches with reranker score above this value are marked as probable duplicates. Default: 0.75.
            </p>
          </div>

          {/* Top-K Retrieval */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              FAISS Semantic Retrieval Candidate Window (Top-K)
            </label>
            <select
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            >
              <option value={3}>Top 3 candidates</option>
              <option value={5}>Top 5 candidates (Recommended balance)</option>
              <option value={8}>Top 8 candidates</option>
              <option value={10}>Top 10 candidates (Comprehensive)</option>
            </select>
            <p className="text-[11px] text-slate-400">
              Number of closest vectors retrieved from the 5,000 empirical corpus before reranking.
            </p>
          </div>

          {/* Active Severity Model */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Active Severity Model Backbone
            </label>
            <select
              value={activeModel}
              onChange={(e) => setActiveModel(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            >
              <option value="severity-dense-v1.0.0">severity-dense-v1.0.0 (Fast CPU Dense Embeddings)</option>
              <option value="deberta-v3-small">microsoft/deberta-v3-small (Transformer Fine-Tuned)</option>
            </select>
            <p className="text-[11px] text-slate-400">
              Switch between lightweight dense model and DeBERTa-v3 architecture checkpoint.
            </p>
          </div>

          {/* Governance Toggles */}
          <div className="space-y-3 pt-1">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={protectHumanOverrides}
                onChange={(e) => setProtectHumanOverrides(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 accent-indigo-600"
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Enforce Human Feedback Isolation (Zero-Poisoning Protection)
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={cacheEmbeddings}
                onChange={(e) => setCacheEmbeddings(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 accent-indigo-600"
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Cache Sentence Embeddings in Memory (Ultra-fast search)
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="submit"
            disabled={savingSettings}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-xs font-semibold shadow-sm transition"
          >
            <Save className="w-4 h-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>

      {/* Database Maintenance Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Database Seed & Corpus Sync
            </h3>
            <p className="text-xs text-slate-500">
              Populate database with empirical Apache Bugzilla records for testing and demonstration.
            </p>
          </div>
          <button
            onClick={handleSeedData}
            disabled={seeding}
            className="flex items-center gap-2 px-4 py-2 border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 rounded-lg text-xs font-semibold transition"
          >
            <PlusCircle className={`w-3.5 h-3.5 ${seeding ? 'animate-spin' : ''}`} />
            <span>{seeding ? 'Seeding...' : 'Seed 25 Empirical Bugs'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
