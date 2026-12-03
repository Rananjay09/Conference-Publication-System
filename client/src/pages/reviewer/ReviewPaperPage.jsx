import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Download,
  ShieldAlert,
  Lock,
  Save,
  Send,
  MessageSquare,
  CheckCircle2,
} from 'lucide-react';
import { submissionService } from '../../services/submissionService';
import { reviewService } from '../../services/reviewService';
import { assignmentService } from '../../services/assignmentService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

const RECOMMENDATIONS = [
  'Strong Accept',
  'Accept',
  'Weak Accept',
  'Borderline',
  'Weak Reject',
  'Reject',
  'Strong Reject',
];

const CRITERIA = [
  { key: 'originality', label: 'Originality' },
  { key: 'technicalQuality', label: 'Technical Quality' },
  { key: 'relevance', label: 'Relevance' },
  { key: 'clarity', label: 'Clarity' },
  { key: 'presentationQuality', label: 'Presentation Quality' },
];

export default function ReviewPaperPage() {
  const { submissionId } = useParams();
  const navigate = useNavigate();
  const { activeUser, showToast } = useDemoRole();

  const [submission, setSubmission] = useState(null);
  const [myReview, setMyReview] = useState(null);
  const [discussions, setDiscussions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmLockOpen, setConfirmLockOpen] = useState(false);

  // Conflict of interest state
  const [coiOpen, setCoiOpen] = useState(false);
  const [coiType, setCoiType] = useState('institutional');
  const [coiReason, setCoiReason] = useState('');

  // Discussion state
  const [discussionMsg, setDiscussionMsg] = useState('');

  const [form, setForm] = useState({
    scores: {
      originality: 4,
      technicalQuality: 4,
      relevance: 4,
      clarity: 4,
      presentationQuality: 4,
    },
    recommendation: 'Accept',
    strengths: '',
    weaknesses: '',
    detailedComments: '',
    suggestionsForImprovement: '',
    confidentialRemarksToChair: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sub, myReviews, msgs] = await Promise.all([
        submissionService.getById(submissionId),
        reviewService.getAll({ submissionId, mine: 'true' }),
        reviewService.getDiscussions(submissionId),
      ]);
      setSubmission(sub);
      setDiscussions(msgs || []);

      const existing = myReviews?.[0] || null;
      setMyReview(existing);
      if (existing) {
        setForm({
          scores: existing.scores || {
            originality: 4,
            technicalQuality: 4,
            relevance: 4,
            clarity: 4,
            presentationQuality: 4,
          },
          recommendation: existing.recommendation || 'Accept',
          strengths: existing.strengths || '',
          weaknesses: existing.weaknesses || '',
          detailedComments: existing.detailedComments || '',
          suggestionsForImprovement: existing.suggestionsForImprovement || '',
          confidentialRemarksToChair: existing.confidentialRemarksToChair || '',
        });
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [submissionId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData, activeUser?._id]);

  const computedAverage = (
    Object.values(form.scores).reduce((sum, n) => sum + Number(n || 0), 0) / 5
  ).toFixed(2);

  const isLocked = myReview?.status === 'submitted';

  const handleSaveDraft = async () => {
    if (!form.strengths.trim() || !form.weaknesses.trim() || !form.detailedComments.trim()) {
      showToast('Please enter strengths, weaknesses, and detailed comments.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await reviewService.saveDraft(
        {
          submissionId,
          ...form,
        },
        myReview?._id
      );
      setMyReview(res.data);
      showToast(res.message);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitFinal = async () => {
    if (!form.strengths.trim() || !form.weaknesses.trim() || !form.detailedComments.trim()) {
      showToast('Please complete strengths, weaknesses, and detailed comments before submitting.', 'error');
      setConfirmLockOpen(false);
      return;
    }
    setSaving(true);
    try {
      let reviewId = myReview?._id;
      if (!reviewId) {
        const draftRes = await reviewService.saveDraft({ submissionId, ...form });
        reviewId = draftRes.data._id;
      }
      const res = await reviewService.submitFinal(reviewId, form);
      showToast(res.message);
      setConfirmLockOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeclareCoi = async (e) => {
    e.preventDefault();
    if (!coiReason.trim()) return;
    try {
      await assignmentService.declareConflict({
        submissionId,
        conflictType: coiType,
        reason: coiReason,
      });
      showToast('Conflict of interest recorded. Assignment declined.');
      setCoiOpen(false);
      navigate('/dashboard/reviewer');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePostDiscussion = async (e) => {
    e.preventDefault();
    if (!discussionMsg.trim()) return;
    try {
      await reviewService.postDiscussion({ submissionId, message: discussionMsg });
      setDiscussionMsg('');
      const msgs = await reviewService.getDiscussions(submissionId);
      setDiscussions(msgs || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return <div className="h-80 bg-white border border-slate-200 rounded-md animate-pulse" />;
  }

  if (!submission) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center text-sm text-slate-600">
        Submission not found.
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Review: ${submission.submissionId}`}
        subtitle={`${submission.title} · Double-Blind Peer Review`}
        breadcrumbs={[
          { label: 'Reviewer', to: '/dashboard/reviewer' },
          { label: submission.submissionId },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {myReview && <StatusBadge status={myReview.status} />}
            {submission.manuscript?.url && (
              <a
                href={submission.manuscript.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
              >
                <Download className="w-3.5 h-3.5" />
                Download Manuscript PDF
              </a>
            )}
            {!isLocked && (
              <button
                type="button"
                onClick={() => setCoiOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Declare Conflict
              </button>
            )}
          </div>
        }
      />

      {coiOpen && (
        <form
          onSubmit={handleDeclareCoi}
          className="mb-6 bg-red-50 border border-red-200 rounded-md p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-red-900">
            Declare Conflict of Interest (COI)
          </h3>
          <p className="text-xs text-red-800">
            Declaring a conflict will immediately notify the Program Chair and remove you from reviewing this paper.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={coiType}
              onChange={(e) => setCoiType(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-red-200 rounded-md"
            >
              <option value="institutional">Same Institution / Department</option>
              <option value="coauthor">Recent Co-author</option>
              <option value="advisor">Advisor / Advisee Relationship</option>
              <option value="personal">Personal / Financial Conflict</option>
              <option value="other">Other</option>
            </select>
            <input
              type="text"
              value={coiReason}
              onChange={(e) => setCoiReason(e.target.value)}
              placeholder="Explain reason for conflict..."
              className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-red-200 rounded-md"
              required
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-semibold bg-red-700 text-white rounded-md"
            >
              Submit COI & Decline
            </button>
            <button
              type="button"
              onClick={() => setCoiOpen(false)}
              className="px-3.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Blind Manuscript Metadata + Review Form */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Manuscript Overview (Double-Blind — Authors Redacted)
              </h2>
              <span className="text-xs text-slate-500">
                {submission.conference?.acronym} · {submission.track}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{submission.abstract}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(submission.keywords || []).map((k) => (
                <span
                  key={k}
                  className="px-2 py-0.5 text-xs bg-slate-100 border border-slate-200 rounded text-slate-700"
                >
                  {k}
                </span>
              ))}
            </div>
          </section>

          {/* Review Evaluation Form */}
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Peer Review Evaluation Form</h2>
                <p className="text-xs text-slate-500">
                  Rate each criterion from 1 (Poor) to 5 (Excellent).
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] uppercase text-slate-500 block">Computed Overall</span>
                <span className="text-lg font-bold text-navy-900 tabular-nums">
                  {computedAverage} / 5.0
                </span>
              </div>
            </div>

            {isLocked && (
              <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  This review was submitted on {formatDate(myReview.submittedAt, true)} and is now
                  locked. Contact the Conference Chair if you need it reopened.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 mb-5">
              {CRITERIA.map((c) => (
                <div key={c.key} className="p-3 rounded bg-slate-50 border border-slate-200">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {c.label}
                  </label>
                  <select
                    disabled={isLocked}
                    value={form.scores[c.key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        scores: { ...prev.scores, [c.key]: Number(e.target.value) },
                      }))
                    }
                    className="w-full px-2 py-1.5 text-sm font-semibold bg-white border border-slate-300 rounded disabled:bg-slate-100"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Overall Recommendation *
                </label>
                <select
                  disabled={isLocked}
                  value={form.recommendation}
                  onChange={(e) => setForm({ ...form, recommendation: e.target.value })}
                  className="w-full sm:w-72 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md disabled:bg-slate-100"
                >
                  {RECOMMENDATIONS.map((rec) => (
                    <option key={rec} value={rec}>
                      {rec}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Strengths of the Paper *
                </label>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  value={form.strengths}
                  onChange={(e) => setForm({ ...form, strengths: e.target.value })}
                  placeholder="Summarize key technical contributions and empirical strengths..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Weaknesses of the Paper *
                </label>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  value={form.weaknesses}
                  onChange={(e) => setForm({ ...form, weaknesses: e.target.value })}
                  placeholder="Note methodological gaps, missing baselines, or unclear proofs..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detailed Comments to Authors *
                </label>
                <textarea
                  rows={4}
                  disabled={isLocked}
                  value={form.detailedComments}
                  onChange={(e) => setForm({ ...form, detailedComments: e.target.value })}
                  placeholder="Provide constructive, actionable review feedback..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Suggestions for Improvement
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={form.suggestionsForImprovement}
                  onChange={(e) =>
                    setForm({ ...form, suggestionsForImprovement: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confidential Remarks to Program Chair (Not visible to authors)
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={form.confidentialRemarksToChair}
                  onChange={(e) =>
                    setForm({ ...form, confidentialRemarksToChair: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md disabled:bg-slate-100"
                />
              </div>
            </div>

            {!isLocked && (
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-md"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLockOpen(true)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Submit & Lock Final Review
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right: Author Rebuttal & Confidential PC Discussion */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-md p-5">
            <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
              Author Rebuttal
            </h3>
            {!submission.rebuttals || submission.rebuttals.length === 0 ? (
              <p className="text-xs text-slate-500 mt-3">
                No author rebuttal has been posted for this submission yet.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {submission.rebuttals.map((reb) => (
                  <div key={reb._id} className="p-3 bg-blue-50/50 border border-blue-200 rounded text-xs">
                    <p className="font-semibold text-navy-900 mb-1">
                      Posted {formatDate(reb.submittedAt, true)}
                    </p>
                    <p className="text-slate-700 leading-relaxed">{reb.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-amber-200 rounded-md p-5">
            <div className="flex items-center gap-2 pb-3 border-b border-amber-100">
              <Lock className="w-4 h-4 text-amber-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                Confidential PC Discussion
              </h3>
            </div>

            <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto">
              {discussions.length === 0 ? (
                <p className="text-xs text-slate-500">No discussion messages yet.</p>
              ) : (
                discussions.map((msg) => (
                  <div key={msg._id} className="p-2.5 bg-slate-50 border border-slate-200 rounded text-xs">
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <strong className="text-navy-900">{msg.sender?.name || 'PC Member'}</strong>
                      <span>{formatDate(msg.createdAt)}</span>
                    </div>
                    <p className="text-slate-700">{msg.message}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handlePostDiscussion} className="mt-3 pt-3 border-t border-slate-100 flex gap-2">
              <input
                type="text"
                value={discussionMsg}
                onChange={(e) => setDiscussionMsg(e.target.value)}
                placeholder="Message Chair & PC..."
                className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-navy-900 text-white rounded"
              >
                <Send className="w-3 h-3" />
              </button>
            </form>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmLockOpen}
        title="Submit & Lock Review"
        message="Once submitted, your peer review is locked for editorial evaluation and can only be reopened by the Conference Chair. Proceed?"
        confirmLabel="Submit Final Review"
        variant="primary"
        loading={saving}
        onConfirm={handleSubmitFinal}
        onCancel={() => setConfirmLockOpen(false)}
      />
    </div>
  );
}
