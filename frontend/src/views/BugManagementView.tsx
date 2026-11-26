import React, { useState, useEffect } from 'react';
import {
  ListFilter,
  Search,
  Plus,
  Trash2,
  Edit2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  ArrowUpDown,
  RefreshCw,
  X,
  Stethoscope,
  Copy
} from 'lucide-react';
import { api } from '../api';
import { Bug, Severity, BugStatus } from '../types';

interface BugManagementProps {
  onNavigate?: (view: string, data?: any) => void;
}

export const BugManagementView: React.FC<BugManagementProps> = ({ onNavigate }) => {
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedBug, setSelectedBug] = useState<Bug | null>(null);

  // Edit status / severity modal
  const [editingBug, setEditingBug] = useState<Bug | null>(null);
  const [editStatus, setEditStatus] = useState<BugStatus>('NEW');
  const [editSeverity, setEditSeverity] = useState<Severity>('normal');
  const [editResolution, setEditResolution] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchBugs = async () => {
    setLoading(true);
    try {
      const res = await api.getBugs({
        page,
        page_size: pageSize,
        severity: severityFilter || undefined,
        status: statusFilter || undefined,
        search: search || undefined
      });
      setBugs(res.bugs);
      setTotal(res.total);
    } catch (err) {
      console.error('Failed to fetch bugs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBugs();
  }, [page, pageSize, severityFilter, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchBugs();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(`Are you sure you want to delete Bug #${id}?`)) return;
    try {
      await api.deleteBug(id);
      setSuccessMsg(`Bug #${id} deleted.`);
      fetchBugs();
      if (selectedBug?.id === id) setSelectedBug(null);
    } catch (err: any) {
      alert(`Error deleting bug: ${err.message}`);
    }
  };

  const handleOpenEdit = (bug: Bug) => {
    setEditingBug(bug);
    setEditStatus(bug.status);
    setEditSeverity(bug.severity);
    setEditResolution(bug.resolution || '');
  };

  const handleSaveEdit = async () => {
    if (!editingBug) return;
    setActionLoading(true);
    try {
      const updated = await api.updateBug(editingBug.id, {
        status: editStatus,
        severity: editSeverity,
        resolution: editResolution
      });
      setSuccessMsg(`Bug #${editingBug.id} updated successfully.`);
      setEditingBug(null);
      fetchBugs();
      if (selectedBug?.id === editingBug.id) {
        setSelectedBug(updated);
      }
    } catch (err: any) {
      alert(`Error updating bug: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const getSeverityBadge = (sev: Severity) => {
    const map: Record<Severity, string> = {
      blocker: 'bg-red-600 text-white',
      critical: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900',
      major: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900',
      normal: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900',
      minor: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800',
      trivial: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800'
    };
    return (
      <span className={`severity-badge severity-${sev} px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider ${map[sev] || 'bg-slate-100 text-slate-700'}`}>
        {sev}
      </span>
    );
  };

  const getStatusBadge = (status: BugStatus) => {
    const map: Record<BugStatus, string> = {
      NEW: 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800',
      ASSIGNED: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800',
      IN_PROGRESS: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
      RESOLVED: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
      CLOSED: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
    };
    return (
      <span className={`status-badge status-${status.toLowerCase()} px-2 py-0.5 rounded text-[11px] font-semibold ${map[status] || 'bg-slate-100 text-slate-600'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bug Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            View, filter, update status, and manage bugs across the full repository.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onNavigate && (
            <button
              onClick={() => onNavigate('submit-bug')}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Submit New Bug</span>
            </button>
          )}
          <button
            onClick={() => fetchBugs()}
            className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, description or bug ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </form>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Severities</option>
            <option value="blocker">Blocker</option>
            <option value="critical">Critical</option>
            <option value="major">Major</option>
            <option value="normal">Normal</option>
            <option value="minor">Minor</option>
            <option value="trivial">Trivial</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="NEW">NEW</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        </div>
      </div>

      {/* Bugs Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Title & Summary</th>
                <th className="px-4 py-3">Product / Comp</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Duplicate</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    <div className="inline-block w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mr-2" />
                    Loading bugs...
                  </td>
                </tr>
              ) : bugs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No bugs found matching current filters.
                  </td>
                </tr>
              ) : (
                bugs.map((bug) => (
                  <tr key={bug.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3 font-mono font-bold text-slate-600 dark:text-slate-300">
                      #{bug.id}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div className="font-medium text-slate-900 dark:text-white line-clamp-1">
                        {bug.title}
                      </div>
                      {bug.description && (
                        <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                          {bug.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      <div>{bug.product || 'Unknown'}</div>
                      <div className="text-[10px] text-slate-400">{bug.component || 'Core'}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {getSeverityBadge(bug.severity)}
                      {bug.predicted_severity && bug.predicted_severity !== bug.severity && (
                        <div className="text-[10px] text-amber-500 font-mono mt-0.5">
                          AI: {bug.predicted_severity}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {getStatusBadge(bug.status)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {bug.is_duplicate ? (
                        <span className="px-1.5 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800 rounded text-[10px] font-semibold">
                          DUP OF #{bug.duplicate_of}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedBug(bug)}
                          title="View Details"
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(bug)}
                          title="Edit Status / Severity"
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {onNavigate && (
                          <button
                            onClick={() => onNavigate('doctor', bug)}
                            title="Diagnose in AI Doctor"
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded"
                          >
                            <Stethoscope className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(bug.id)}
                          title="Delete Bug"
                          className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Showing <strong>{(page - 1) * pageSize + 1}</strong> to{' '}
            <strong>{Math.min(page * pageSize, total)}</strong> of <strong>{total}</strong> bugs
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded disabled:opacity-50 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              Previous
            </button>
            <span className="font-semibold text-slate-700 dark:text-slate-300">Page {page}</span>
            <button
              disabled={page * pageSize >= total}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded disabled:opacity-50 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Bug Details Modal */}
      {selectedBug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-indigo-600 dark:text-indigo-400">
                  Bug #{selectedBug.id}
                </span>
                {getSeverityBadge(selectedBug.severity)}
                {getStatusBadge(selectedBug.status)}
              </div>
              <button
                onClick={() => setSelectedBug(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">{selectedBug.title}</h3>
              <p className="text-xs text-slate-500 mt-1">
                {selectedBug.product} &bull; {selectedBug.component} &bull; Version: {selectedBug.version || 'trunk'}
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-mono">
              {selectedBug.description || 'No detailed description provided.'}
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="text-slate-400 font-semibold mb-1">AI Severity Prediction</div>
                <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {selectedBug.predicted_severity || selectedBug.severity}
                  {selectedBug.severity_confidence && (
                    <span className="text-slate-400 font-normal ml-2">
                      ({(selectedBug.severity_confidence * 100).toFixed(1)}% conf)
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="text-slate-400 font-semibold mb-1">Duplicate Status</div>
                <div className="font-mono text-slate-800 dark:text-slate-200">
                  {selectedBug.is_duplicate ? (
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      Duplicate of #{selectedBug.duplicate_of}
                    </span>
                  ) : (
                    <span>Original Bug (No duplicate)</span>
                  )}
                </div>
              </div>
            </div>

            {selectedBug.resolution && (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 rounded-lg text-xs text-emerald-900 dark:text-emerald-200">
                <div className="font-semibold mb-0.5">Resolution / Patch:</div>
                <div className="font-mono">{selectedBug.resolution}</div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedBug(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Bug Modal */}
      {editingBug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Update Bug #{editingBug.id}
              </h3>
              <button onClick={() => setEditingBug(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as BugStatus)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                >
                  <option value="NEW">NEW</option>
                  <option value="ASSIGNED">ASSIGNED</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Severity Override (Human Decision)
                </label>
                <select
                  value={editSeverity}
                  onChange={(e) => setEditSeverity(e.target.value as Severity)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                >
                  <option value="blocker">blocker</option>
                  <option value="critical">critical</option>
                  <option value="major">major</option>
                  <option value="normal">normal</option>
                  <option value="minor">minor</option>
                  <option value="trivial">trivial</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Resolution Notes / Commit Hash
                </label>
                <textarea
                  rows={2}
                  value={editResolution}
                  onChange={(e) => setEditResolution(e.target.value)}
                  placeholder="e.g. Fixed via git commit abc1234 or marked FIXED"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditingBug(null)}
                className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                disabled={actionLoading}
                onClick={handleSaveEdit}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
              >
                {actionLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
