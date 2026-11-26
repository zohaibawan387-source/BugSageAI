import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Bug } from '../types';
import { Copy, CheckCircle2, XCircle, AlertTriangle, Layers } from 'lucide-react';

export const DuplicateReviewView: React.FC = () => {
  const [duplicateBugs, setDuplicateBugs] = useState<Bug[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const loadDuplicateQueue = async () => {
    setLoading(true);
    try {
      const res = await api.getBugs({ is_duplicate: true, page_size: 50 });
      setDuplicateBugs(res.bugs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDuplicateQueue();
  }, []);

  const handleDecision = async (bugId: number, targetId: number | null | undefined, decision: 'CONFIRM_DUPLICATE' | 'REJECT_DUPLICATE') => {
    try {
      await api.reviewDuplicate(bugId, targetId || 0, decision, 'Human-in-the-loop triage queue');
      setActionNotice(`Action logged: ${decision} for Bug #${bugId}`);
      loadDuplicateQueue();
    } catch (err: any) {
      alert(`Review action failed: ${err.message}`);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Duplicate Review & Verification Queue</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Human-in-the-loop review station for defect reports flagged as potential duplicates by the AI reranker.
        </p>
      </div>

      {actionNotice && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-500 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
        </div>
      ) : duplicateBugs.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-12 text-center shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">All Duplicate Reviews Cleared!</h3>
          <p className="text-xs text-slate-400 mt-1">
            No pending duplicate pairs requiring human review at this time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {duplicateBugs.map((bug) => (
            <div
              key={bug.id}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-xl p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
                    Bug #{bug.id}
                  </span>
                  <span className="text-xs text-slate-500">
                    [{bug.product} · {bug.component}]
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">
                    Potential Duplicate
                  </span>
                </div>

                <div className="text-xs text-slate-400">
                  Target Parent: <strong className="text-blue-500">Bug #{bug.duplicate_of || 'Corpus Reference'}</strong> · Conf: {bug.duplicate_confidence ? `${bug.duplicate_confidence}%` : 'High'}
                </div>
              </div>

              {/* Side-by-side or comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Incoming Bug #{bug.id}
                  </span>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{bug.title}</p>
                  <p className="text-slate-500 mt-1 line-clamp-2">{bug.description || 'No description provided.'}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Target Duplicate Reference #{bug.duplicate_of || 'Matched'}
                  </span>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Historical Root Issue in [{bug.component}]
                  </p>
                  <p className="text-slate-500 mt-1">
                    Marked for review due to strong semantic vector similarity and lexical n-gram token overlap.
                  </p>
                </div>
              </div>

              {/* Decision Buttons */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => handleDecision(bug.id, bug.duplicate_of, 'REJECT_DUPLICATE')}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
                >
                  <XCircle className="w-4 h-4 text-rose-500" />
                  <span>Reject (Distinct Defect)</span>
                </button>
                <button
                  onClick={() => handleDecision(bug.id, bug.duplicate_of, 'CONFIRM_DUPLICATE')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium transition flex items-center gap-1.5 shadow-md shadow-blue-600/20"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Duplicate & Link</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
