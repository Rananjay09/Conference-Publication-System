import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, Save } from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';

const BANNER_OPTIONS = [
  { label: 'Academic Keynote & Auditorium', url: '/assets/ai-conference.jpg' },
  { label: 'University Research Laboratory', url: '/assets/data-science.jpg' },
  { label: 'University Library Architecture', url: '/assets/software-engineering.jpg' },
  { label: 'Seminar & Symposium Hall', url: '/assets/research-conference.jpg' },
  { label: 'Collegiate Reading Hall', url: '/assets/university-research.jpg' },
];

const toDateInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

const defaultFutureDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export default function ConferenceFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useDemoRole();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    acronym: '',
    description: '',
    bannerImage: '/assets/research-conference.jpg',
    institution: '',
    venue: '',
    startDate: defaultFutureDate(90),
    endDate: defaultFutureDate(93),
    status: 'open',
    researchAreasText: 'Artificial Intelligence, Machine Learning',
    paperCategoriesText: 'Full Paper (8 pages), Short Paper (4 pages), Poster',
    deadlines: {
      submission: defaultFutureDate(30),
      review: defaultFutureDate(55),
      notification: defaultFutureDate(70),
      cameraReady: defaultFutureDate(80),
    },
    callForPapers: {
      overview: '',
      guidelines: 'Double-blind anonymous IEEE two-column PDF manuscript (maximum 15 MB).',
      formattingRules: 'PDF only, max 15 MB, IEEE two-column style.',
      topicsText: 'Deep Learning, Distributed Systems, Trustworthy AI',
      isPublished: true,
    },
    tracks: [
      { name: 'Artificial Intelligence', description: 'Core theory and applications' },
      { name: 'Machine Learning', description: 'Statistical learning and optimization' },
    ],
  });

  useEffect(() => {
    if (!isEdit) return;
    conferenceService
      .getById(id)
      .then((c) => {
        setForm({
          title: c.title || '',
          acronym: c.acronym || '',
          description: c.description || '',
          bannerImage: c.bannerImage || '/assets/research-conference.jpg',
          institution: c.institution || '',
          venue: c.venue || '',
          startDate: toDateInput(c.startDate),
          endDate: toDateInput(c.endDate),
          status: c.status || 'open',
          researchAreasText: (c.researchAreas || []).join(', '),
          paperCategoriesText: (c.paperCategories || []).join(', '),
          deadlines: {
            submission: toDateInput(c.deadlines?.submission),
            review: toDateInput(c.deadlines?.review),
            notification: toDateInput(c.deadlines?.notification),
            cameraReady: toDateInput(c.deadlines?.cameraReady),
          },
          callForPapers: {
            overview: c.callForPapers?.overview || '',
            guidelines: c.callForPapers?.guidelines || '',
            formattingRules: c.callForPapers?.formattingRules || '',
            topicsText: (c.callForPapers?.topics || []).join(', '),
            isPublished: c.callForPapers?.isPublished ?? true,
          },
          tracks:
            c.tracks?.length > 0
              ? c.tracks
              : [{ name: 'Main Track', description: 'General submissions' }],
        });
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, isEdit, showToast]);

  const handleAddTrack = () => {
    setForm((prev) => ({
      ...prev,
      tracks: [...prev.tracks, { name: '', description: '' }],
    }));
  };

  const handleRemoveTrack = (idx) => {
    if (form.tracks.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      tracks: prev.tracks.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.acronym.trim() || !form.venue.trim() || !form.institution.trim()) {
      showToast('Please complete all mandatory conference details.', 'error');
      return;
    }

    const payload = {
      title: form.title.trim(),
      acronym: form.acronym.trim().toUpperCase(),
      description: form.description.trim(),
      bannerImage: form.bannerImage,
      institution: form.institution.trim(),
      venue: form.venue.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      status: form.status,
      researchAreas: form.researchAreasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      paperCategories: form.paperCategoriesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      tracks: form.tracks.filter((t) => t.name.trim()),
      deadlines: form.deadlines,
      callForPapers: {
        overview: form.callForPapers.overview || form.description,
        guidelines: form.callForPapers.guidelines,
        formattingRules: form.callForPapers.formattingRules,
        topics: form.callForPapers.topicsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isPublished: form.callForPapers.isPublished,
      },
    };

    setSaving(true);
    try {
      if (isEdit) {
        const res = await conferenceService.update(id, payload);
        showToast(res.message);
      } else {
        const res = await conferenceService.create(payload);
        showToast(res.message);
      }
      navigate('/dashboard/organizer/conferences');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-72 bg-white border border-slate-200 rounded-md animate-pulse" />;
  }

  return (
    <div>
      <PageHeader
        title={isEdit ? `Edit Conference: ${form.acronym}` : 'Create Academic Conference'}
        subtitle="Configure conference metadata, research tracks, submission deadlines, and Call for Papers."
        breadcrumbs={[
          { label: 'Organizer', to: '/dashboard/organizer' },
          { label: 'Conferences', to: '/dashboard/organizer/conferences' },
          { label: isEdit ? 'Edit' : 'Create' },
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        {/* Core Info */}
        <section className="bg-white border border-slate-200 rounded-md p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
            1. Conference Identity & Venue
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Conference Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="International Conference on Cloud Computing"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Acronym *
              </label>
              <input
                type="text"
                required
                value={form.acronym}
                onChange={(e) => setForm({ ...form, acronym: e.target.value })}
                placeholder="ICCC 2027"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Organizing Institution *
              </label>
              <input
                type="text"
                required
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                placeholder="University Computing Consortium"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Venue *</label>
              <input
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Academic Auditorium, Singapore"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                <option value="draft">Draft (Unpublished)</option>
                <option value="open">Open for Submissions</option>
                <option value="review">In Peer Review</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Date *
              </label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Conference Banner Image
              </label>
              <select
                value={form.bannerImage}
                onChange={(e) => setForm({ ...form, bannerImage: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                {BANNER_OPTIONS.map((opt) => (
                  <option key={opt.url} value={opt.url}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description *
              </label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </section>

        {/* Deadlines */}
        <section className="bg-white border border-slate-200 rounded-md p-6">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2.5 mb-4">
            2. Important Deadlines
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { key: 'submission', label: 'Submission Deadline *' },
              { key: 'review', label: 'Review Deadline *' },
              { key: 'notification', label: 'Notification Date *' },
              { key: 'cameraReady', label: 'Camera-Ready Due *' },
            ].map((item) => (
              <div key={item.key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {item.label}
                </label>
                <input
                  type="date"
                  required
                  value={form.deadlines[item.key]}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      deadlines: { ...prev.deadlines, [item.key]: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Tracks & Categories */}
        <section className="bg-white border border-slate-200 rounded-md p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-base font-semibold text-slate-900">
              3. Research Tracks, Areas & Categories
            </h2>
            <button
              type="button"
              onClick={handleAddTrack}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-navy-50 text-navy-800 border border-navy-200 rounded"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Track
            </button>
          </div>

          <div className="space-y-2.5">
            {form.tracks.map((tr, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={tr.name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      tracks: prev.tracks.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Track Name"
                  className="sm:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={tr.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      tracks: prev.tracks.map((item, i) =>
                        i === idx ? { ...item, description: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Track Scope / Description"
                  className="sm:col-span-7 px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveTrack(idx)}
                  disabled={form.tracks.length <= 1}
                  className="sm:col-span-1 text-red-700 hover:bg-red-50 p-2 rounded disabled:opacity-30"
                  aria-label="Remove track"
                >
                  <Trash2 className="w-4 h-4 mx-auto" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Research Areas (comma-separated)
              </label>
              <input
                type="text"
                value={form.researchAreasText}
                onChange={(e) => setForm({ ...form, researchAreasText: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paper Categories (comma-separated)
              </label>
              <input
                type="text"
                value={form.paperCategoriesText}
                onChange={(e) => setForm({ ...form, paperCategoriesText: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </section>

        {/* Call for Papers Content */}
        <section className="bg-white border border-slate-200 rounded-md p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
            4. Call for Papers (CFP) Content
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              CFP Overview
            </label>
            <textarea
              rows={2}
              value={form.callForPapers.overview}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  callForPapers: { ...prev.callForPapers, overview: e.target.value },
                }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Submission Guidelines
            </label>
            <textarea
              rows={2}
              value={form.callForPapers.guidelines}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  callForPapers: { ...prev.callForPapers, guidelines: e.target.value },
                }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              CFP Topics (comma-separated)
            </label>
            <input
              type="text"
              value={form.callForPapers.topicsText}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  callForPapers: { ...prev.callForPapers, topicsText: e.target.value },
                }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/dashboard/organizer/conferences')}
            className="px-4 py-2 text-sm font-medium bg-white border border-slate-300 rounded-md text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : isEdit ? 'Update Conference' : 'Publish Conference'}
          </button>
        </div>
      </form>
    </div>
  );
}
