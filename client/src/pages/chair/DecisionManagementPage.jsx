import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  FileEdit,
  Send,
  Unlock,
  BellRing,
  Lock,
} from 'lucide-react';
import { reviewService } from '../../services/reviewService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

export default function DecisionManagementPage() {
  const { showToast } = useDemoRole();
  const [papers, setPapers] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [editingDraftChoice, setEditingDraftChoice] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);

  const loadDecisions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await reviewService.getDecisions();
      setPapers(list || []);
      if (list?.length > 0) {
        setSelectedId((prev) => {
          const target = list.find((p) => p._id === prev) || list[0];
          setRemarks(target.decision?.remarks || '');
          return target._id;
        });
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDecisions();
  }, [loadDecisions]);

  const selectedPaper = papers.find((p) => p._id === selectedId);

  const handleSelectPaper = (paper) => {
    setSelectedId(paper._id);
    setRemarks(paper.decision?.remarks || '');
    setEditingDraftChoice(false);
  };

  const handleRecordDecision = async (outcome, publishImmediately = false) => {
    if (!selectedPaper) return;
    setSaving(true);
    try {
      const res = await reviewService.makeDecision({
        submissionId: selectedPaper._id,
        outcome,
        remarks,
        publishImmediately,
      });
      showToast(res.message);
      setEditingDraftChoice(false);
      await loadDecisions();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedPaper) return;
    setSaving(true);
    try {
      const res = await reviewService.publishDecision(selectedPaper._id);
      showToast(res.message);
      await loadDecisions();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReopenReview = async (reviewId) => {
    try {
      const res = await reviewService.reopen(reviewId);
      showToast(res.message);
      await loadDecisions();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBulkNotify = async () => {
    setSaving(true);
    try {
      const res = await reviewService.bulkNotifyDecisions();
      showToast(res.message);
      setBulkConfirmOpen(false);
      await loadDecisions();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const unpublishedReadyCount = papers.filter(
    (p) => p.decision?.outcome && p.decision.outcome !== 'pending' && !p.decision.isPublished
  ).length;

  const isDecisionFinalized = Boolean(
    selectedPaper?.decision?.isPublished ||
      ['accepted', 'accepted_with_revision', 'rejected', 'withdrawn'].includes(
        selectedPaper?.status
      )
  );
  const hasDraftDecision =
    !isDecisionFinalized &&
    Boolean(selectedPaper?.decision?.outcome && selectedPaper.decision.outcome !== 'pending');

  const filteredPapers = papers.filter((p) => {
    const finalized =
      p.decision?.isPublished ||
      ['accepted', 'accepted_with_revision', 'rejected', 'withdrawn'].includes(p.status);
    if (filterMode === 'pending') return !finalized;
    if (filterMode === 'decided') return finalized;
    return true;
  });

  return (
    <div>
      <PageHeader
        title="Editorial Decision Desk"
        subtitle="Inspect peer review scores, average metrics, and author rebuttals to record and publish final decisions."
        breadcrumbs={[
          { label: 'Chair', to: '/dashboard/chair' },
          { label: 'Decision Management' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setBulkConfirmOpen(true)}
            disabled={unpublishedReadyCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md disabled:opacity-50"
          >
            <BellRing className="w-3.5 h-3.5" />
            Bulk Publish & Notify ({unpublishedReadyCount})
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-md overflow-hidden max-h-[760px] flex flex-col">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Papers ({filteredPapers.length})
            </span>
            <div className="flex gap-1">
              {[
                { key: 'all', label: 'All' },
                { key: 'pending', label: 'Awaiting' },
                { key: 'decided', label: 'Decided' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterMode(tab.key)}
                  className={`px-2 py-1 text-[11px] font-medium rounded ${
                    filterMode === tab.key
                      ? 'bg-navy-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="divide-y divide-slate-200 overflow-y-auto flex-1">
            {loading ? (
              <div className="p-6 text-xs text-slate-500">Loading papers...</div>
            ) : filteredPapers.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 text-center">
                No papers match this filter.
              </div>
            ) : (
              filteredPapers.map((paper) => (
                <button
                  key={paper._id}
                  type="button"
                  onClick={() => handleSelectPaper(paper)}
                  className={`w-full text-left p-4 transition-colors ${
                    paper._id === selectedId
                      ? 'bg-navy-50 border-l-4 border-l-navy-900'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-semibold text-navy-900">
                      {paper.submissionId}
                    </span>
                    <StatusBadge status={paper.status} />
                  </div>
                  <p className="text-sm font-medium text-slate-900 line-clamp-2">{paper.title}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Reviews: {paper.reviewSummary?.completedCount}/
                      {paper.reviewSummary?.totalAssigned}
                    </span>
                    <span className="font-semibold text-navy-900 tabular-nums">
                      Avg: {paper.reviewSummary?.averageScore ?? 'N/A'} / 5
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Decision Panel */}
        <div className="lg:col-span-7 space-y-5">
          {!selectedPaper ? (
            <div className="bg-white border border-slate-200 rounded-md p-8 text-center text-sm text-slate-500">
              Select a paper to evaluate reviews and record an editorial decision.
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-md p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <span className="font-mono text-xs font-semibold text-navy-900">
                      {selectedPaper.submissionId} · {selectedPaper.conference?.acronym} ·{' '}
                      {selectedPaper.track}
                    </span>
                    <h2 className="text-lg font-semibold text-slate-900 mt-1">
                      {selectedPaper.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Authors: {(selectedPaper.authors || []).map((a) => a.name).join(', ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] uppercase text-slate-500 block">
                      Calculated Average Score
                    </span>
                    <span className="text-2xl font-bold text-navy-900 tabular-nums">
                      {selectedPaper.reviewSummary?.averageScore ?? '—'} / 5.0
                    </span>
                  </div>
                </div>

                {/* Individual Reviews */}
                <div className="mt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Submitted Reviews ({selectedPaper.reviews?.length || 0})
                  </h3>
                  {(selectedPaper.reviews || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No reviews recorded yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {selectedPaper.reviews.map((rev) => (
                        <div
                          key={rev._id}
                          className="p-3.5 rounded bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              {rev.reviewer?.name || 'Reviewer'} ({rev.reviewer?.affiliation})
                            </span>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={rev.status} />
                              <span className="px-2 py-0.5 bg-white border border-slate-300 rounded font-medium">
                                {rev.recommendation}
                              </span>
                              <span className="px-2 py-0.5 bg-navy-900 text-white rounded font-semibold tabular-nums">
                                {rev.overallScore}/5
                              </span>
                              {rev.status === 'submitted' && !isDecisionFinalized && (
                                <button
                                  type="button"
                                  onClick={() => handleReopenReview(rev._id)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded hover:bg-amber-100"
                                >
                                  <Unlock className="w-3 h-3" />
                                  Reopen
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-slate-700">
                            <strong>Strengths:</strong> {rev.strengths}
                          </p>
                          <p className="text-slate-700">
                            <strong>Weaknesses:</strong> {rev.weaknesses}
                          </p>
                          {rev.confidentialRemarksToChair && (
                            <p className="text-amber-900 bg-amber-50 p-2 rounded border border-amber-200">
                              <strong>Confidential to Chair:</strong>{' '}
                              {rev.confidentialRemarksToChair}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Author Rebuttal */}
                {selectedPaper.rebuttal && (
                  <div className="mt-5 p-3.5 rounded bg-blue-50/50 border border-blue-200 text-xs">
                    <p className="font-semibold text-navy-900 mb-1">Author Rebuttal</p>
                    <p className="text-slate-700 leading-relaxed">
                      {selectedPaper.rebuttal.content}
                    </p>
                  </div>
                )}

                {/* Chair Decision Controls */}
                <div className="mt-6 pt-5 border-t border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Chair Final Decision Control
                    </h3>
                    <div className="flex items-center gap-2 text-xs">
                      <span>Current Decision:</span>
                      <StatusBadge status={selectedPaper.decision?.outcome || 'pending'} />
                      {isDecisionFinalized && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                          <Lock className="w-3 h-3" />
                          Published & Locked
                        </span>
                      )}
                    </div>
                  </div>

                  {isDecisionFinalized ? (
                    <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">
                          Final decision has been published and the author has been notified.
                        </span>
                        {selectedPaper.decision?.decidedAt && (
                          <span className="text-slate-500 tabular-nums">
                            Decided on {formatDate(selectedPaper.decision.decidedAt, true)}
                          </span>
                        )}
                      </div>
                      {selectedPaper.decision?.remarks && (
                        <div className="pt-2 border-t border-slate-200 text-sm text-slate-700">
                          <p className="text-[11px] font-semibold uppercase text-slate-500 mb-1">
                            Published Chair Remarks
                          </p>
                          <p>{selectedPaper.decision.remarks}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Chair Decision Remarks (sent to authors upon publication)
                        </label>
                        <textarea
                          rows={3}
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          placeholder="Summarize editorial rationale, required camera-ready revisions, or reviewer synthesis..."
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>

                      {hasDraftDecision && !editingDraftChoice ? (
                        <div className="p-4 rounded-md bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="text-xs text-slate-700 space-y-1">
                            <p className="font-semibold text-navy-900">
                              Draft decision recorded:{' '}
                              <span className="capitalize">
                                {selectedPaper.decision.outcome.replace(/_/g, ' ')}
                              </span>
                            </p>
                            <p>
                              Click <strong>Publish Decision</strong> to finalize this outcome and
                              notify the author, or{' '}
                              <button
                                type="button"
                                onClick={() => setEditingDraftChoice(true)}
                                className="text-navy-800 font-semibold underline"
                              >
                                change decision
                              </button>
                              .
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={handlePublish}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md disabled:opacity-50 shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Publish Decision
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleRecordDecision('accepted', false)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-md disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Accept Paper
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleRecordDecision('accepted_with_revision', false)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-md disabled:opacity-50"
                          >
                            <FileEdit className="w-3.5 h-3.5" />
                            Accept with Revision
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleRecordDecision('rejected', false)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-red-700 hover:bg-red-800 text-white rounded-md disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject Paper
                          </button>

                          {hasDraftDecision && (
                            <button
                              type="button"
                              onClick={() => setEditingDraftChoice(false)}
                              className="ml-auto text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                              Cancel Change
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={bulkConfirmOpen}
        title="Bulk Publish & Notify Authors"
        message={`This will publish ${unpublishedReadyCount} recorded draft decision(s) and notify all corresponding authors. Continue?`}
        confirmLabel="Publish & Notify All"
        variant="primary"
        loading={saving}
        onConfirm={handleBulkNotify}
        onCancel={() => setBulkConfirmOpen(false)}
      />
    </div>
  );
}
