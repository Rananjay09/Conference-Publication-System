import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Download,
  Upload,
  Edit3,
  Trash2,
  MessageSquare,
  Send,
  Lock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { submissionService } from '../../services/submissionService';
import { reviewService } from '../../services/reviewService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate, formatFileSize } from '../../utils/formatters';

export default function SubmissionDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeRole, showToast } = useDemoRole();

  const [submission, setSubmission] = useState(null);
  const [discussions, setDiscussions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', abstract: '', keywords: '' });
  const [replacementFile, setReplacementFile] = useState(null);
  const [replacementNotes, setReplacementNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  // Rebuttal state
  const [rebuttalText, setRebuttalText] = useState('');
  const [rebuttalPoints, setRebuttalPoints] = useState('');
  const [postingRebuttal, setPostingRebuttal] = useState(false);

  // Confidential PC Discussion state (for Chair / Reviewer / Admin)
  const [discussionMsg, setDiscussionMsg] = useState('');
  const [postingDiscussion, setPostingDiscussion] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const sub = await submissionService.getById(id);
      setSubmission(sub);
      setEditForm({
        title: sub.title,
        abstract: sub.abstract,
        keywords: (sub.keywords || []).join(', '),
      });

      if (activeRole !== 'author') {
        const msgs = await reviewService.getDiscussions(id);
        setDiscussions(msgs || []);
      } else {
        setDiscussions([]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, activeRole, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveMetadata = async (e) => {
    e.preventDefault();
    try {
      await submissionService.update(id, {
        title: editForm.title,
        abstract: editForm.abstract,
        keywords: editForm.keywords,
      });
      showToast('Paper metadata updated.');
      setEditMode(false);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitDraft = async () => {
    try {
      await submissionService.update(id, { status: 'submitted' });
      showToast('Draft submitted for peer review.');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUploadReplacement = async (e) => {
    e.preventDefault();
    if (!replacementFile) return;
    setUploading(true);
    try {
      const res = await submissionService.uploadManuscript(
        id,
        replacementFile,
        replacementNotes || 'Updated manuscript version'
      );
      showToast(res.message);
      setReplacementFile(null);
      setReplacementNotes('');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleWithdraw = async () => {
    try {
      const res = await submissionService.withdraw(id);
      showToast(res.message);
      setWithdrawOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePostRebuttal = async (e) => {
    e.preventDefault();
    if (!rebuttalText.trim()) return;
    setPostingRebuttal(true);
    try {
      await submissionService.submitRebuttal({
        submissionId: id,
        content: rebuttalText,
        addressedPoints: rebuttalPoints,
      });
      showToast('Author rebuttal submitted and shared with reviewers.');
      setRebuttalText('');
      setRebuttalPoints('');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPostingRebuttal(false);
    }
  };

  const handlePostDiscussion = async (e) => {
    e.preventDefault();
    if (!discussionMsg.trim()) return;
    setPostingDiscussion(true);
    try {
      await reviewService.postDiscussion({
        submissionId: id,
        message: discussionMsg,
        isInitiatedByChair: activeRole === 'chair' && discussions.length === 0,
      });
      setDiscussionMsg('');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPostingDiscussion(false);
    }
  };

  if (loading) {
    return <div className="h-72 bg-white border border-slate-200 rounded-md animate-pulse" />;
  }

  if (!submission) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center">
        <p className="text-sm font-semibold text-slate-800">Submission not found</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-3 text-xs font-semibold text-navy-800 hover:underline"
        >
          Go back
        </button>
      </div>
    );
  }

  const deadlinePassed =
    submission.conference?.deadlines?.submission &&
    new Date() > new Date(submission.conference.deadlines.submission);

  const canAuthorEdit =
    activeRole === 'author' &&
    submission.status !== 'withdrawn' &&
    (submission.status === 'draft' ||
      submission.status === 'accepted_with_revision' ||
      !deadlinePassed);

  const canWithdraw =
    activeRole === 'author' &&
    submission.status !== 'withdrawn' &&
    !submission.decision?.isPublished;

  return (
    <div>
      <PageHeader
        title={submission.title}
        subtitle={`${submission.submissionId} · ${submission.conference?.acronym || ''} · Track: ${submission.track}`}
        breadcrumbs={[
          {
            label: activeRole === 'author' ? 'My Submissions' : 'Paper Management',
            to:
              activeRole === 'author'
                ? '/dashboard/author/submissions'
                : '/dashboard/chair/papers',
          },
          { label: submission.submissionId },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={submission.status} />
            {submission.manuscript?.url && (
              <a
                href={submission.manuscript.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
              >
                <Download className="w-3.5 h-3.5" />
                Download Manuscript (PDF)
              </a>
            )}
            {submission.status === 'draft' && activeRole === 'author' && (
              <button
                type="button"
                onClick={handleSubmitDraft}
                className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-md"
              >
                Finalize & Submit Paper
              </button>
            )}
            {canWithdraw && (
              <button
                type="button"
                onClick={() => setWithdrawOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Withdraw
              </button>
            )}
          </div>
        }
      />

      {submission.status === 'draft' && activeRole === 'author' && (
        <div className="mb-5 p-4 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              This submission is currently saved as a <strong>Draft</strong> and is not yet
              visible to the Conference Chair for reviewer assignment. Click{' '}
              <strong>Finalize & Submit Paper</strong> to submit it for peer review.
            </span>
          </div>
          <button
            type="button"
            onClick={handleSubmitDraft}
            className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-md shrink-0"
          >
            Finalize & Submit Paper
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Paper Metadata */}
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-semibold text-slate-900">Paper Metadata & Abstract</h2>
              {canAuthorEdit && (
                <button
                  type="button"
                  onClick={() => setEditMode((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:underline"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {editMode ? 'Cancel Edit' : 'Edit Details'}
                </button>
              )}
            </div>

            {editMode ? (
              <form onSubmit={handleSaveMetadata} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Abstract</label>
                  <textarea
                    rows={4}
                    value={editForm.abstract}
                    onChange={(e) => setEditForm({ ...editForm, abstract: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keywords (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={editForm.keywords}
                    onChange={(e) => setEditForm({ ...editForm, keywords: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-navy-900 text-white rounded-md"
                >
                  Save Changes
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed">{submission.abstract}</p>

                <div className="flex flex-wrap gap-1.5">
                  {(submission.keywords || []).map((kw) => (
                    <span
                      key={kw}
                      className="px-2.5 py-0.5 text-xs bg-slate-100 text-slate-700 border border-slate-200 rounded"
                    >
                      {kw}
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Authors</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(submission.authors || []).map((a, i) => (
                      <div key={i} className="p-2.5 rounded bg-slate-50 border border-slate-200 text-xs">
                        <p className="font-semibold text-slate-900">
                          {a.name}{' '}
                          {a.isCorresponding && (
                            <span className="text-[10px] text-navy-700 font-medium">
                              (Corresponding)
                            </span>
                          )}
                        </p>
                        <p className="text-slate-600">{a.affiliation}</p>
                        <p className="text-slate-400">{a.email}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Editorial Decision Box (when published or visible to Chair) */}
          {(submission.decision?.isPublished || activeRole !== 'author') && (
            <section className="bg-white border border-slate-200 rounded-md p-6">
              <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
                Editorial Decision
              </h2>
              {submission.decision?.isPublished ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span className="text-sm font-semibold text-slate-900">Published Outcome:</span>
                      <StatusBadge status={submission.decision.outcome} />
                    </div>
                    {submission.decision.averageScore !== null && (
                      <span className="text-xs font-semibold text-navy-900 bg-navy-50 px-2.5 py-1 rounded border border-navy-200">
                        Average Score: {submission.decision.averageScore} / 5.0
                      </span>
                    )}
                  </div>
                  {submission.decision.remarks && (
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded text-sm text-slate-700">
                      <p className="text-xs font-semibold uppercase text-slate-500 mb-1">
                        Chair Remarks
                      </p>
                      {submission.decision.remarks}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Final decision has not been published yet. Status:{' '}
                  <strong className="capitalize">{submission.decision?.outcome || 'pending'}</strong>.
                </p>
              )}
            </section>
          )}

          {/* Reviews (Anonymized for Author in Double-Blind Workflow) */}
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
              Peer Review Evaluations ({submission.reviews?.length || 0})
            </h2>
            {!submission.reviews || submission.reviews.length === 0 ? (
              <p className="text-xs text-slate-500">
                No submitted reviews are currently available for display.
              </p>
            ) : (
              <div className="space-y-4">
                {submission.reviews.map((rev, idx) => (
                  <div key={rev._id || idx} className="p-4 rounded border border-slate-200 bg-slate-50">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-bold text-navy-900">
                        {rev.anonymousLabel || rev.reviewer?.name || `Reviewer #${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-2">
                        {rev.recommendation && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-white border border-slate-300 rounded">
                            {rev.recommendation}
                          </span>
                        )}
                        <span className="px-2 py-0.5 text-xs font-semibold bg-navy-900 text-white rounded tabular-nums">
                          Score: {rev.overallScore} / 5
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] mb-3">
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-500 block">Originality</span>
                        <strong>{rev.scores?.originality}/5</strong>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-500 block">Technical</span>
                        <strong>{rev.scores?.technicalQuality}/5</strong>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-500 block">Relevance</span>
                        <strong>{rev.scores?.relevance}/5</strong>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-500 block">Clarity</span>
                        <strong>{rev.scores?.clarity}/5</strong>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-500 block">Presentation</span>
                        <strong>{rev.scores?.presentationQuality}/5</strong>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-slate-700">
                      <p>
                        <strong>Strengths:</strong> {rev.strengths}
                      </p>
                      <p>
                        <strong>Weaknesses:</strong> {rev.weaknesses}
                      </p>
                      <p>
                        <strong>Detailed Comments:</strong> {rev.detailedComments}
                      </p>
                      {rev.suggestionsForImprovement && (
                        <p>
                          <strong>Suggestions:</strong> {rev.suggestionsForImprovement}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Author Rebuttal Section */}
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
              Author Rebuttal & Clarifications
            </h2>

            {(submission.rebuttals || []).length > 0 ? (
              <div className="space-y-3 mb-5">
                {submission.rebuttals.map((reb) => (
                  <div
                    key={reb._id}
                    className="p-4 rounded bg-blue-50/50 border border-blue-200 text-xs text-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-navy-900">
                        Author Response ({formatDate(reb.submittedAt, true)})
                      </span>
                      {reb.addressedPoints && (
                        <span className="text-[11px] text-slate-500">
                          Focus: {reb.addressedPoints}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{reb.content}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 mb-4">No author rebuttal submitted yet.</p>
            )}

            {activeRole === 'author' && submission.rebuttalAllowed && submission.status !== 'withdrawn' && (
              <form onSubmit={handlePostRebuttal} className="space-y-3 pt-3 border-t border-slate-100">
                <input
                  type="text"
                  value={rebuttalPoints}
                  onChange={(e) => setRebuttalPoints(e.target.value)}
                  placeholder="Points addressed (e.g. Reviewer #1 ablation request, complexity bound)"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <textarea
                  rows={3}
                  value={rebuttalText}
                  onChange={(e) => setRebuttalText(e.target.value)}
                  placeholder="Write your concise, factual rebuttal addressing reviewer feedback..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <button
                  type="submit"
                  disabled={postingRebuttal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {postingRebuttal ? 'Submitting...' : 'Submit Rebuttal'}
                </button>
              </form>
            )}
          </section>

          {/* Confidential PC Discussion (Strictly Hidden from Authors) */}
          {activeRole !== 'author' && (
            <section className="bg-white border border-amber-200 rounded-md p-6">
              <div className="flex items-center justify-between border-b border-amber-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-700" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Confidential Program Committee Discussion
                  </h2>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  Hidden from Authors
                </span>
              </div>

              <div className="space-y-3 mb-4">
                {discussions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No committee discussion messages yet. Initiate deliberation below.
                  </p>
                ) : (
                  discussions.map((msg) => (
                    <div
                      key={msg._id}
                      className="p-3.5 rounded bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-navy-900">
                          {msg.sender?.name || 'Committee Member'} ({msg.senderRole})
                          {msg.isInitiatedByChair && ' · Chair Initiation'}
                        </span>
                        <span className="text-slate-400">{formatDate(msg.createdAt, true)}</span>
                      </div>
                      <p className="text-sm text-slate-700">{msg.message}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePostDiscussion} className="flex gap-2">
                <input
                  type="text"
                  value={discussionMsg}
                  onChange={(e) => setDiscussionMsg(e.target.value)}
                  placeholder="Post confidential comment to Program Committee..."
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <button
                  type="submit"
                  disabled={postingDiscussion}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 text-white rounded-md hover:bg-navy-800"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Post
                </button>
              </form>
            </section>
          )}
        </div>

        {/* Right Sidebar: Manuscript & Version History */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-md p-5">
            <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
              Manuscript & Version History
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Current File</dt>
                <dd className="font-medium text-slate-800 truncate max-w-[160px]">
                  {submission.manuscript?.originalName || 'Not uploaded'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">File Size</dt>
                <dd className="text-slate-700">{formatFileSize(submission.manuscript?.size)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="text-slate-700">{formatDate(submission.submittedAt)}</dd>
              </div>
            </dl>

            {canAuthorEdit && (
              <form onSubmit={handleUploadReplacement} className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">Replace / Upload New Version</p>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setReplacementFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600"
                />
                <input
                  type="text"
                  value={replacementNotes}
                  onChange={(e) => setReplacementNotes(e.target.value)}
                  placeholder="Revision note (e.g. Fixed Fig. 2)"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                />
                <button
                  type="submit"
                  disabled={!replacementFile || uploading}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-navy-900 text-white rounded-md disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading...' : 'Upload New Version'}
                </button>
              </form>
            )}

            {!canAuthorEdit && activeRole === 'author' && deadlinePassed && submission.status !== 'withdrawn' && (
              <p className="mt-3 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                Submission deadline passed; manuscript replacement is locked.
              </p>
            )}

            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Versions ({submission.versions?.length || 0})
              </p>
              <div className="space-y-2">
                {(submission.versions || [])
                  .slice()
                  .reverse()
                  .map((v) => (
                    <div
                      key={v._id || v.versionNumber}
                      className="p-2.5 rounded bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">v{v.versionNumber}</p>
                        <p className="text-[11px] text-slate-500 truncate">{v.notes}</p>
                        <p className="text-[10px] text-slate-400">{formatDate(v.uploadedAt, true)}</p>
                      </div>
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-navy-800 hover:underline font-medium shrink-0"
                      >
                        PDF
                      </a>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={withdrawOpen}
        title="Withdraw Submission"
        message={`Are you sure you want to withdraw "${submission.submissionId} — ${submission.title}"? Withdrawn papers are removed from peer review consideration.`}
        confirmLabel="Confirm Withdrawal"
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawOpen(false)}
      />
    </div>
  );
}
