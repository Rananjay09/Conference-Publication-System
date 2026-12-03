import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, ArrowRight, Upload } from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import { useDemoRole } from '../../context/DemoRoleContext';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';

export default function CallForPapersPage() {
  const [conferences, setConferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const { switchRole } = useDemoRole();
  const navigate = useNavigate();

  useEffect(() => {
    conferenceService
      .getAll({ status: 'open' })
      .then((list) => setConferences(list || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmitFor = (confId) => {
    switchRole('author');
    navigate(`/dashboard/author/submit?conferenceId=${confId}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 border-b border-slate-200 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Open Calls for Papers (CFP)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Published Calls for Papers currently welcoming original research manuscripts.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-52 bg-white border border-slate-200 rounded-md animate-pulse" />
          ))}
        </div>
      ) : conferences.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-10 text-center text-sm text-slate-600">
          No open Calls for Papers at this moment. Check the{' '}
          <Link to="/conferences" className="text-navy-800 font-semibold underline">
            Conferences Directory
          </Link>
          .
        </div>
      ) : (
        <div className="space-y-6">
          {conferences.map((conf) => (
            <article
              key={conf._id}
              className="bg-white border border-slate-200 rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="lg:col-span-4 bg-slate-100">
                <img
                  src={conf.bannerImage || '/assets/research-conference.jpg'}
                  alt={conf.acronym}
                  className="w-full h-56 lg:h-full object-cover"
                />
              </div>
              <div className="lg:col-span-8 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 text-xs font-bold bg-navy-900 text-white rounded">
                      {conf.acronym}
                    </span>
                    <StatusBadge status={conf.status} />
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1 ml-auto">
                      <Calendar className="w-3.5 h-3.5" />
                      Deadline: <strong>{formatDate(conf.deadlines?.submission)}</strong>
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{conf.title}</h2>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {conf.callForPapers?.overview || conf.description}
                  </p>
                  {conf.callForPapers?.topics?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {conf.callForPapers.topics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded text-slate-700"
                        >
                          <CheckCircle2 className="w-3 h-3 text-navy-700" />
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to={`/conferences/${conf._id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 hover:underline"
                  >
                    Read Full CFP & Guidelines
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleSubmitFor(conf._id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Submit Paper
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
