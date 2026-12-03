import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  UserPlus,
  Trash2,
  ShieldAlert,
  Sparkles,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { submissionService } from '../../services/submissionService';
import { assignmentService } from '../../services/assignmentService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';

export default function ReviewerAssignmentPage() {
  const [searchParams] = useSearchParams();
  const requestedSubmissionId = searchParams.get('submissionId') || '';
  const { activeRole, showToast } = useDemoRole();

  const [submissions, setSubmissions] = useState([]);
  const [selectedId, setSelectedId] = useState(requestedSubmissionId);
  const [recommendations, setRecommendations] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [search, setSearch] = useState('');
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Conflict recording form
  const [coiFormOpen, setCoiFormOpen] = useState(false);
  const [coiReviewerId, setCoiReviewerId] = useState('');
  const [coiType, setCoiType] = useState('institutional');
  const [coiReason, setCoiReason] = useState('');

  // Reassign dropdown state
  const [reassignTargetId, setReassignTargetId] = useState('');
  const [reassignNewReviewerId, setReassignNewReviewerId] = useState('');

  const loadSubmissions = useCallback(async () => {
    setLoadingSubs(true);
    try {
      const list = await submissionService.getAll();
      const eligible = (list || []).filter((s) => s.status !== 'draft' && s.status !== 'withdrawn');
      setSubmissions(eligible);
      setSelectedId((prev) => {
        if (requestedSubmissionId && eligible.some((s) => s._id === requestedSubmissionId)) {
          return requestedSubmissionId;
        }
        if (prev && eligible.some((s) => s._id === prev)) {
          return prev;
        }
        return eligible[0]?._id || '';
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingSubs(false);
    }
  }, [requestedSubmissionId, showToast]);

  const loadPaperContext = useCallback(async (subId) => {
    if (!subId) return;
    setLoadingRecs(true);
    try {
      const [recs, coiList] = await Promise.all([
        assignmentService.getRecommendations(subId),
        assignmentService.getConflicts({ submissionId: subId, status: 'active' }),
      ]);
      setRecommendations(recs || []);
      setConflicts(coiList || []);
      if (recs?.length > 0 && !coiReviewerId) {
        setCoiReviewerId(recs[0].reviewer._id);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingRecs(false);
    }
  }, [coiReviewerId, showToast]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions, activeRole]);

  useEffect(() => {
    const onFocus = () => loadSubmissions();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadSubmissions]);

  useEffect(() => {
    if (selectedId) {
      loadPaperContext(selectedId);
    }
  }, [selectedId, loadPaperContext]);

  const selectedSubmission = submissions.find((s) => s._id === selectedId);

  const handleAssign = async (reviewerId) => {
    try {
      const res = await assignmentService.assign({
        submissionId: selectedId,
        reviewerId,
      });
      showToast(res.message);
      await Promise.all([loadSubmissions(), loadPaperContext(selectedId)]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveAssignment = async (assignmentId) => {
    try {
      const res = await assignmentService.remove(assignmentId);
      showToast(res.message);
      await Promise.all([loadSubmissions(), loadPaperContext(selectedId)]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReassign = async (assignmentId) => {
    if (!reassignNewReviewerId) return;
    try {
      const res = await assignmentService.reassign(assignmentId, {
        newReviewerId: reassignNewReviewerId,
      });
      showToast(res.message);
      setReassignTargetId('');
      setReassignNewReviewerId('');
      await Promise.all([loadSubmissions(), loadPaperContext(selectedId)]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeclareConflict = async (e) => {
    e.preventDefault();
    if (!coiReviewerId || !coiReason.trim()) return;
    try {
      await assignmentService.declareConflict({
        submissionId: selectedId,
        reviewerId: coiReviewerId,
        conflictType: coiType,
        reason: coiReason,
      });
      showToast('Conflict of interest recorded.');
      setCoiReason('');
      setCoiFormOpen(false);
      await Promise.all([loadSubmissions(), loadPaperContext(selectedId)]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filteredSubs = submissions.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.submissionId.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.track.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Reviewer Assignment & Conflict Control"
        subtitle="Manually assign Program Committee reviewers with explainable keyword recommendations and strict COI enforcement."
        breadcrumbs={[
          { label: 'Chair', to: '/dashboard/chair' },
          { label: 'Reviewer Assignment' },
        ]}
        actions={
          <button
            type="button"
            onClick={loadSubmissions}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-md"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Submissions
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Paper Selector */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-md overflow-hidden flex flex-col max-h-[760px]">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Filter papers by ID, title, or track..."
            />
          </div>
          <div className="divide-y divide-slate-200 overflow-y-auto flex-1">
            {loadingSubs ? (
              <div className="p-6 text-xs text-slate-500">Loading submissions...</div>
            ) : (
              filteredSubs.map((sub) => {
                const isSelected = sub._id === selectedId;
                return (
                  <button
                    key={sub._id}
                    type="button"
                    onClick={() => setSelectedId(sub._id)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected ? 'bg-navy-50 border-l-4 border-l-navy-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs font-semibold text-navy-900">
                        {sub.submissionId}
                      </span>
                      <StatusBadge status={sub.reviewProgress?.status} />
                    </div>
                    <p className="text-sm font-medium text-slate-900 line-clamp-2">{sub.title}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>{sub.track}</span>
                      <span>
                        {sub.reviewProgress?.assignedCount || 0} assigned
                        {sub.conflictCount > 0 && (
                          <span className="ml-2 text-red-700 font-semibold">
                            · {sub.conflictCount} COI
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Selected Paper Assignments, COI & Recommendations */}
        <div className="lg:col-span-7 space-y-6">
          {!selectedSubmission ? (
            <div className="bg-white border border-slate-200 rounded-md p-8 text-center text-sm text-slate-500">
              Select a paper from the left to manage reviewer assignments.
            </div>
          ) : (
            <>
              {/* Selected Paper Header & Assigned Reviewers */}
              <div className="bg-white border border-slate-200 rounded-md p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <span className="font-mono text-xs font-semibold text-navy-900">
                      {selectedSubmission.submissionId} · {selectedSubmission.track}
                    </span>
                    <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                      {selectedSubmission.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(selectedSubmission.keywords || []).map((k) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 text-[11px] bg-slate-100 border border-slate-200 rounded text-slate-700"
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCoiFormOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Record Conflict
                  </button>
                </div>

                {coiFormOpen && (
                  <form
                    onSubmit={handleDeclareConflict}
                    className="mb-4 p-4 rounded bg-red-50 border border-red-200 space-y-2.5"
                  >
                    <p className="text-xs font-semibold text-red-900">
                      Record Chair Conflict of Interest
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={coiReviewerId}
                        onChange={(e) => setCoiReviewerId(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-red-200 rounded"
                      >
                        {recommendations.map((r) => (
                          <option key={r.reviewer._id} value={r.reviewer._id}>
                            {r.reviewer.name} ({r.reviewer.affiliation})
                          </option>
                        ))}
                      </select>
                      <select
                        value={coiType}
                        onChange={(e) => setCoiType(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-red-200 rounded"
                      >
                        <option value="coauthor">Co-author</option>
                        <option value="institutional">Institutional</option>
                        <option value="advisor">Advisor / Advisee</option>
                        <option value="personal">Personal</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={coiReason}
                      onChange={(e) => setCoiReason(e.target.value)}
                      placeholder="Conflict details..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-red-200 rounded"
                      required
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-xs font-semibold bg-red-700 text-white rounded"
                      >
                        Save Conflict
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoiFormOpen(false)}
                        className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Declared Conflicts Alert */}
                {conflicts.length > 0 && (
                  <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-xs text-red-900">
                    <p className="font-semibold flex items-center gap-1.5 mb-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Active Conflicts of Interest ({conflicts.length})
                    </p>
                    <ul className="space-y-1">
                      {conflicts.map((c) => (
                        <li key={c._id}>
                          <strong>{c.reviewer?.name}</strong> — {c.conflictType}: {c.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Current Assignments */}
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Currently Assigned Reviewers ({selectedSubmission.assignments?.length || 0})
                </h3>
                {(selectedSubmission.assignments || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No reviewers assigned yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedSubmission.assignments.map((a) => (
                      <div
                        key={a._id}
                        className="p-3 rounded bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{a.reviewer?.name}</p>
                          <p className="text-slate-500">{a.reviewer?.affiliation}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={a.invitationStatus} />
                          <StatusBadge status={a.reviewStatus} />
                          <button
                            type="button"
                            onClick={() =>
                              setReassignTargetId(reassignTargetId === a._id ? '' : a._id)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-slate-300 rounded hover:bg-slate-100 text-slate-700"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Reassign
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAssignment(a._id)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 border border-red-200 rounded hover:bg-red-100 text-red-700"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                        </div>

                        {reassignTargetId === a._id && (
                          <div className="w-full pt-2 mt-1 border-t border-slate-200 flex gap-2">
                            <select
                              value={reassignNewReviewerId}
                              onChange={(e) => setReassignNewReviewerId(e.target.value)}
                              className="flex-1 px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                            >
                              <option value="">Select replacement reviewer...</option>
                              {recommendations
                                .filter((r) => !r.alreadyAssigned)
                                .map((r) => (
                                  <option key={r.reviewer._id} value={r.reviewer._id}>
                                    {r.reviewer.name} {r.hasConflict ? '(CONFLICTED)' : ''}
                                  </option>
                                ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleReassign(a._id)}
                              className="px-3 py-1 bg-navy-900 text-white rounded text-xs font-semibold"
                            >
                              Confirm
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Explainable Keyword-Based Reviewer Recommendation List */}
              <div className="bg-white border border-slate-200 rounded-md p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-navy-700" />
                      Program Committee & Expertise Recommendations
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ranked by keyword & track overlap minus current workload. Conflicted reviewers are blocked.
                    </p>
                  </div>
                </div>

                {loadingRecs ? (
                  <p className="text-xs text-slate-500">Computing reviewer matches...</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {recommendations.map((rec) => (
                      <div
                        key={rec.reviewer._id}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {rec.reviewer.name}
                            </span>
                            <span className="text-xs text-slate-500">
                              · {rec.reviewer.affiliation}
                            </span>
                            <span className="px-2 py-0.5 text-[11px] bg-slate-100 border border-slate-200 rounded text-slate-700 tabular-nums">
                              Workload: {rec.workload} paper(s)
                            </span>
                          </div>
                          <p className="text-xs text-navy-800 font-medium">{rec.explanation}</p>
                          <div className="flex flex-wrap gap-1">
                            {(rec.reviewer.researchInterests || []).map((interest) => (
                              <span
                                key={interest}
                                className={`px-2 py-0.5 text-[10px] rounded border ${
                                  rec.matchedKeywords.includes(interest)
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                {interest}
                              </span>
                            ))}
                          </div>
                          {rec.hasConflict && (
                            <p className="text-xs text-red-700 font-semibold flex items-center gap-1 pt-0.5">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Blocked — Conflict of Interest: {rec.conflictDetails}
                            </p>
                          )}
                          {rec.potentialAffiliationConflict && (
                            <p className="text-xs text-amber-700 font-medium">
                              Warning: Same institutional affiliation as an author.
                            </p>
                          )}
                        </div>

                        <div className="shrink-0">
                          {rec.alreadyAssigned ? (
                            <span className="inline-block px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-600 rounded border border-slate-200">
                              Already Assigned
                            </span>
                          ) : rec.hasConflict ? (
                            <button
                              type="button"
                              onClick={() => handleAssign(rec.reviewer._id)}
                              title="Click to inspect conflict block"
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-red-50 text-red-700 border border-red-200 rounded-md hover:bg-red-100"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Conflict Blocked
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAssign(rec.reviewer._id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              Assign Reviewer
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
