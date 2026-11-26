import React, { useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileCode,
  FileText,
  Filter,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Layers
} from 'lucide-react';
import { getAuthToken } from '../api';

export const ExportReportsView: React.FC = () => {
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [product, setProduct] = useState('');

  const buildQuery = () => {
    const q = new URLSearchParams();
    if (severity) q.set('severity', severity);
    if (status) q.set('status', status);
    if (product) q.set('product', product);
    return q.toString();
  };

  const handleDownload = (type: 'csv' | 'json' | 'html') => {
    const q = buildQuery();
    const token = getAuthToken();
    let endpoint = '';

    if (type === 'csv') endpoint = `/api/reports/export/csv?${q}`;
    else if (type === 'json') endpoint = `/api/reports/export/json?${q}`;
    else if (type === 'html') endpoint = `/api/reports/summary-html?${q}`;

    // Open in new tab or trigger download
    window.open(endpoint, '_blank');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
            <Download className="w-5 h-5" />
            <span>DATA EXTRACTION & AUDIT EXPORTS</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Export Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Export filtered bug repositories, duplicate linkages, and triage summaries in standard enterprise formats.
          </p>
        </div>

        <div className="export-chip flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Real-time DB Stream Export</span>
        </div>
      </div>

      {/* Export Filter Settings */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
          <Filter className="w-4 h-4 text-indigo-500" />
          <span>Configure Export Filter Criteria</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Severity Filter
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            >
              <option value="">All Severities</option>
              <option value="blocker">Blocker</option>
              <option value="critical">Critical</option>
              <option value="major">Major</option>
              <option value="normal">Normal</option>
              <option value="minor">Minor</option>
              <option value="trivial">Trivial</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Status Filter
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            >
              <option value="">All Statuses</option>
              <option value="NEW">NEW</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Product Filter (Substring Match)
            </label>
            <input
              type="text"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="e.g. Apache or Tomcat"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
        </div>
      </div>

      {/* Export Format Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* CSV Format */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-emerald-500 transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">CSV Spreadsheet</h3>
              <p className="text-xs text-slate-500 mt-1">
                Comma-separated values ideal for Excel, pandas dataframes, and business intelligence exports.
              </p>
            </div>
            <div className="text-[11px] text-slate-400 font-mono bg-slate-50 dark:bg-slate-800/60 p-2 rounded">
              Fields: id, title, severity, status, product, is_duplicate, duplicate_of
            </div>
          </div>

          <button
            onClick={() => handleDownload('csv')}
            className="export-action w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV Report</span>
          </button>
        </div>

        {/* JSON Format */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-indigo-500 transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Structured JSON</h3>
              <p className="text-xs text-slate-500 mt-1">
                Full programmatic JSON payload complete with AI predicted severity, duplicate candidates, and audit timestamps.
              </p>
            </div>
            <div className="text-[11px] text-slate-400 font-mono bg-slate-50 dark:bg-slate-800/60 p-2 rounded">
              Includes full nested bug metadata and confidence scores
            </div>
          </div>

          <button
            onClick={() => handleDownload('json')}
            className="export-action w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download JSON Array</span>
          </button>
        </div>

        {/* Printable HTML Summary */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-purple-500 transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Printable HTML Summary</h3>
              <p className="text-xs text-slate-500 mt-1">
                Self-contained printable HTML dashboard suitable for stakeholder presentations and executive triage sign-off.
              </p>
            </div>
            <div className="text-[11px] text-slate-400 font-mono bg-slate-50 dark:bg-slate-800/60 p-2 rounded">
              Formatted with CSS styles, KPI blocks, and clean print layout
            </div>
          </div>

          <button
            onClick={() => handleDownload('html')}
            className="export-action w-full flex items-center justify-center gap-2 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Printable HTML Report</span>
          </button>
        </div>
      </div>
    </div>
  );
};
