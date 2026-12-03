import { Calendar, MapPin, Building2, ArrowRight, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatDate, formatDateRange } from '../../utils/formatters';

export default function ConferenceCard({ conference }) {
  return (
    <article className="bg-white border border-slate-200 rounded-md overflow-hidden flex flex-col hover:border-navy-600/50 transition-colors">
      <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden relative">
        <img
          src={conference.bannerImage || '/assets/research-conference.jpg'}
          alt={`${conference.acronym} — ${conference.title}`}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute top-3 left-3">
          <span className="inline-block px-2.5 py-1 text-xs font-semibold bg-navy-950/90 text-white rounded">
            {conference.acronym}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <StatusBadge status={conference.status} />
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-base font-semibold text-slate-900 leading-snug">
          {conference.title}
        </h3>

        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{conference.institution}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{formatDateRange(conference.startDate, conference.endDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{conference.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-navy-800 font-medium">
            <Clock className="w-3.5 h-3.5 text-navy-600 shrink-0" />
            <span>Submission Deadline: {formatDate(conference.deadlines?.submission)}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(conference.researchAreas || []).slice(0, 3).map((area) => (
            <span
              key={area}
              className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-700 rounded border border-slate-200"
            >
              {area}
            </span>
          ))}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {conference.stats?.totalSubmissions ?? 0} submissions
          </span>
          <Link
            to={`/conferences/${conference._id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 hover:text-navy-600"
          >
            View Details
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
