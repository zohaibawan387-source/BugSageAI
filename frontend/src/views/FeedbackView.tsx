import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  Filter,
  Plus,
  RefreshCw,
  Clock,
  ThumbsUp,
  ThumbsDown,
  FileCheck,
  Info
} from 'lucide-react';
import { api } from '../api';
import { HumanFeedback } from '../types';

export const FeedbackView: React.FC = () => {
  const [feedbackList, setFeedbackList] = useState<HumanFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [showForm, setShowForm] = useState(false);

  // New feedback form
  const [bugId, setBugId] = useState('');
  const [feedbackType, setFeedbackType] = useState('severity_override');
  const [machinePred, setMachinePred] = useState('normal');
  const [humanDecision, setHumanDecision] = useState('critical');
  const [resolution, setResolution] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const fetchFeedback = async () => {
    setLoading(true);
    try {
      const list = await api.listFeedback();
      setFeedbackList(list);
    } catch (err) {
      console.error('Failed to load feedback', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bugId) return;

    setSubmitting(true);
    setStatusMsg(null);
    try {
      await api.submitFeedback({
        bug_id: Number(bugId),
        feedback_type: feedbackType,
        machine_prediction: machinePred,
        human_decision: humanDecision,
        actual_resolution: resolution
      });
      setStatusMsg('Human feedback securely recorded into audit trail.');
      setShowForm(false);
      setBugId('');
      setResolution('');
      fetchFeedback();
    } catch (err: any) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = filterType
    ? feedbackList.filter((f) => f.feedback_type === filterType)
    : feedbackList;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
            <UserCheck className="w-5 h-5" />
            <span>HUMAN-IN-THE-LOOP SAFEGUARDS</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Human Feedback & Auditing
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Immutable log of human severity corrections, duplicate review decisions, and confirmed fixes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Human Override</span>
          </button>
          <button
            onClick={fetchFeedback}
            className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Safety Policy Notice */}
      <div className="feedback-notice bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          <strong>Security & Reliability Boundary:</strong> Machine predictions and human override decisions are stored in separate audit channels. To protect model integrity against adversarial poisoning, production weights are never retrained on unverified ad-hoc submissions.
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Record Feedback Form Modal / Drawer */}
      {showForm && (
        <form onSubmit={handleSubmitFeedback} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Record Human Decision / Override
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Bug ID *
              </label>
              <input
                type="number"
                required
                value={bugId}
                onChange={(e) => setBugId(e.target.value)}
                placeholder="e.g. 101"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Feedback Type
              </label>
              <select
                value={feedbackType}
                onChange={(e) => setFeedbackType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="severity_override">Severity Override</option>
                <option value="duplicate_confirmation">Duplicate Confirmation</option>
                <option value="duplicate_rejection">Duplicate Rejection</option>
                <option value="doctor_solution_confirmed">Doctor Solution Confirmed</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Machine Prediction
              </label>
              <input
                type="text"
                value={machinePred}
                onChange={(e) => setMachinePred(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Human Final Decision *
              </label>
              <input
                type="text"
                required
                value={humanDecision}
                onChange={(e) => setHumanDecision(e.target.value)}
                placeholder="e.g. critical OR duplicate of #42"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Actual Resolution / Notes
              </label>
              <input
                type="text"
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder="e.g. Fixed in commit abc1234"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
            >
              {submitting ? 'Recording...' : 'Submit Override'}
            </button>
          </div>
        </form>
      )}

      {/* Filter and Audit Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Filter className="w-4 h-4 text-slate-400" />
            <span>Audit Records ({filtered.length})</span>
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300"
          >
            <option value="">All Feedback Types</option>
            <option value="severity_override">Severity Overrides</option>
            <option value="duplicate_confirmation">Duplicate Confirmations</option>
            <option value="duplicate_rejection">Duplicate Rejections</option>
            <option value="doctor_solution_confirmed">Doctor Confirmations</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Bug ID</th>
                <th className="px-4 py-3">Feedback Type</th>
                <th className="px-4 py-3">AI Prediction</th>
                <th className="px-4 py-3">Human Decision</th>
                <th className="px-4 py-3">Verified By</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading feedback logs...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No human feedback entries recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      #{item.bug_id}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {item.feedback_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {item.machine_prediction || 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {item.human_decision}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {item.user_email}
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Audited
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
