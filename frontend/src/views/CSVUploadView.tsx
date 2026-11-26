import React, { useState } from 'react';
import { api } from '../api';
import { Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, ArrowRight, Download } from 'lucide-react';

interface CSVUploadViewProps {
  onNavigate: (view: string) => void;
}

export const CSVUploadView: React.FC<CSVUploadViewProps> = ({ onNavigate }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await api.uploadCSV(file);
      setResult(res);
    } catch (err: any) {
      setError(err.message || 'CSV Ingestion failed');
    } finally {
      setUploading(false);
    }
  };

  const downloadSampleTemplate = () => {
    const csvContent =
      "title,description,product,component,version,priority,severity\n" +
      "NullPointerException in StandardWrapperValve.invoke,Server fails to respond to GET requests,Tomcat,Core,2.4.1,P1,critical\n" +
      "SocketAppender loses logging events under high load,Network socket timeout on port 4560,Log4j,Appender,1.2.8,P2,major\n" +
      "Typo in help documentation parameter description,Missing parameter in usage flag,Apache,Docs,1.0,P5,trivial\n";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'bugsage_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Bulk Defect Ingestion via CSV</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload bulk bug tracking datasets (Bugzilla, Jira, GitHub Issues) for automated batch classification and duplicate detection.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-8 shadow-sm">
        <div className="csv-dropzone border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center hover:border-blue-500 transition cursor-pointer relative bg-slate-50/50 dark:bg-slate-900/30">
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
          <div className="inline-flex p-4 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-2xl mb-3">
            <Upload className="w-8 h-8" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {file ? file.name : 'Choose a CSV file or drag & drop here'}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {file ? `${(file.size / 1024).toFixed(1)} KB` : 'Supports standard Bugzilla / Jira CSV exports'}
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            onClick={downloadSampleTemplate}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Sample CSV Template</span>
          </button>

          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            title={!file ? 'Choose a CSV file first' : undefined}
            className="primary-action w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition shadow-lg shadow-blue-600/30 disabled:opacity-50"
          >
            {uploading ? 'Processing & Ingesting Dataset...' : 'Start AI Batch Ingestion'}
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-6 shadow-sm space-y-4 animate-fade-in">
          <div className="flex items-center gap-2 text-emerald-500">
            <CheckCircle2 className="w-5 h-5" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Batch Triage Summary</h3>
          </div>
          <p className="text-xs text-slate-500">{result.message}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-800 text-center">
              <span className="text-xs text-slate-400 block">Rows Processed</span>
              <span className="text-xl font-bold text-slate-900 dark:text-white">{result.total_rows_processed}</span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-800 text-center">
              <span className="text-xs text-slate-400 block">Bugs Ingested</span>
              <span className="text-xl font-bold text-emerald-500">{result.total_bugs_inserted}</span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-800 text-center">
              <span className="text-xs text-slate-400 block">Duplicates Flagged</span>
              <span className="text-xl font-bold text-amber-500">{result.duplicates_detected}</span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-800 text-center">
              <span className="text-xs text-slate-400 block">High Severity</span>
              <span className="text-xl font-bold text-rose-500">{result.high_severity_alerts}</span>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              onClick={() => onNavigate('bugs')}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
            >
              <span>View Ingested Bugs in Bug Management</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
