import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Building2,
  FileText,
  Clock,
  CheckCircle2,
  ArrowLeft,
  Upload,
} from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import { useDemoRole } from '../../context/DemoRoleContext';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, formatDateRange } from '../../utils/formatters';

export default function ConferenceDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { switchRole } = useDemoRole();
  const [conference, setConference] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    conferenceService
      .getById(id)
      .then((data) => {
        if (active) setConference(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmitPaper = () => {
    switchRole('author');
    navigate(`/dashboard/author/submit?conferenceId=${conference._id}`);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-64 bg-white border border-slate-200 rounded-md animate-pulse" />
        <div className="h-48 bg-white border border-slate-200 rounded-md animate-pulse" />
      </div>
    );
  }

  if (error || !conference) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-semibold text-slate-900">Conference unavailable</h2>
        <p className="text-sm text-slate-600 mt-1">{error || 'Record not found.'}</p>
        <Link
          to="/conferences"
          className="inline-flex items-center gap-1.5 mt-4 text-sm font-semibold text-navy-800 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Conferences
        </Link>
      </div>
    );
  }

  const canSubmit = conference.status === 'open' || conference.status === 'review';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/conferences"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Conferences Directory
      </Link>

      {/* Banner Card */}
      <div className="bg-white border border-slate-200 rounded-md overflow-hidden mb-8">
        <div className="relative h-64 sm:h-80 bg-navy-950">
          <img
            src={conference.bannerImage || '/assets/research-conference.jpg'}
            alt={conference.title}
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/40 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-white">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="px-2.5 py-0.5 text-xs font-bold bg-white text-navy-950 rounded">
                {conference.acronym}
              </span>
              <StatusBadge status={conference.status} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{conference.title}</h1>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                {conference.institution}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {formatDateRange(conference.startDate, conference.endDate)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {conference.venue}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-slate-50 border-t border-slate-200">
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            {conference.description}
          </p>
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleSubmitPaper}
              disabled={!canSubmit}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-4 h-4" />
              {conference.status === 'open'
                ? 'Submit Paper to Conference'
                : canSubmit
                ? 'Submit Late / Revision'
                : 'Submissions Closed'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {/* Call for Papers */}
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <h2 className="text-lg font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
              Call for Papers (CFP)
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {conference.callForPapers?.overview || conference.description}
            </p>

            {conference.callForPapers?.topics?.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Topics of Interest
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {conference.callForPapers.topics.map((topic) => (
                    <li
                      key={topic}
                      className="flex items-start gap-2 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-navy-700 shrink-0 mt-0.5" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Submission Guidelines & Formatting */}
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <h2 className="text-lg font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
              Submission Guidelines & Paper Categories
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {conference.callForPapers?.guidelines}
            </p>
            <div className="mt-4 p-4 bg-navy-50 border border-navy-100 rounded text-xs text-navy-900">
              <strong>Formatting Policy:</strong>{' '}
              {conference.callForPapers?.formattingRules}
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Accepted Paper Categories
              </h3>
              <div className="flex flex-wrap gap-2">
                {(conference.paperCategories || []).map((cat) => (
                  <span
                    key={cat}
                    className="px-3 py-1 text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200 rounded"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Research Tracks */}
          <section className="bg-white border border-slate-200 rounded-md p-6">
            <h2 className="text-lg font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
              Research Tracks ({conference.tracks?.length || 0})
            </h2>
            <div className="divide-y divide-slate-100">
              {(conference.tracks || []).map((track, idx) => (
                <div key={track._id || idx} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-navy-900">{track.name}</p>
                  {track.description && (
                    <p className="text-xs text-slate-600 mt-0.5">{track.description}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Sidebar: Important Dates & Committee */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-md p-5">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
              <Clock className="w-4 h-4 text-navy-700" />
              Important Dates
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Submission Deadline</dt>
                <dd className="font-semibold text-navy-900 tabular-nums">
                  {formatDate(conference.deadlines?.submission)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Review Deadline</dt>
                <dd className="font-medium text-slate-800 tabular-nums">
                  {formatDate(conference.deadlines?.review)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Decision Notification</dt>
                <dd className="font-medium text-slate-800 tabular-nums">
                  {formatDate(conference.deadlines?.notification)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Camera-Ready Due</dt>
                <dd className="font-medium text-slate-800 tabular-nums">
                  {formatDate(conference.deadlines?.cameraReady)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-5">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
              <FileText className="w-4 h-4 text-navy-700" />
              Organizing Leadership
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <p className="text-slate-500 uppercase font-semibold">Program Chair</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {conference.chair?.name || 'Prof. Vikram Mehta'}
                </p>
                <p className="text-slate-600">{conference.chair?.affiliation || conference.institution}</p>
              </div>
              <div>
                <p className="text-slate-500 uppercase font-semibold">Conference Organizer</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {conference.organizer?.name || 'Dr. Sophia Chen'}
                </p>
                <p className="text-slate-600">{conference.organizer?.affiliation || conference.institution}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
