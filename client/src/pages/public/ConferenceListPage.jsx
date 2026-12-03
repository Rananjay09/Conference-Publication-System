import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter } from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import ConferenceCard from '../../components/conference/ConferenceCard';
import SearchBar from '../../components/common/SearchBar';

const AREAS = [
  'all',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Software Engineering',
  'Cybersecurity',
  'Natural Language Processing',
];

export default function ConferenceListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [researchArea, setResearchArea] = useState(searchParams.get('area') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [timeframe, setTimeframe] = useState(searchParams.get('timeframe') || 'all');
  const [conferences, setConferences] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    conferenceService
      .getAll({
        search: search || undefined,
        researchArea: researchArea !== 'all' ? researchArea : undefined,
        status: status !== 'all' ? status : undefined,
        timeframe: timeframe !== 'all' ? timeframe : undefined,
      })
      .then((list) => {
        if (active) setConferences(list || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, researchArea, status, timeframe]);

  const resetFilters = () => {
    setSearch('');
    setResearchArea('all');
    setStatus('all');
    setTimeframe('all');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 border-b border-slate-200 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Academic Conferences Directory
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Explore upcoming and past conferences, inspect Calls for Papers, and submit research manuscripts.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-md p-4 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search by conference title, acronym, venue, or institution..."
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={researchArea}
              onChange={(e) => setResearchArea(e.target.value)}
              aria-label="Filter by research area"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-navy-600"
            >
              <option value="all">All Research Areas</option>
              {AREAS.filter((a) => a !== 'all').map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by conference status"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-navy-600"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open for Submissions</option>
              <option value="review">In Peer Review</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              aria-label="Filter by timeframe"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-navy-600"
            >
              <option value="all">Upcoming & Past</option>
              <option value="upcoming">Upcoming Only</option>
              <option value="past">Past Conferences</option>
            </select>
          </div>
        </div>

        {(search || researchArea !== 'all' || status !== 'all' || timeframe !== 'all') && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-navy-700" />
              Showing {conferences.length} matching conference(s)
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-navy-800 hover:underline"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 bg-white border border-slate-200 rounded-md animate-pulse" />
          ))}
        </div>
      ) : conferences.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-10 text-center max-w-xl mx-auto">
          <img
            src="/assets/university-research.jpg"
            alt="Academic research library"
            className="w-full h-44 object-cover rounded mb-5 border border-slate-200"
          />
          <h3 className="text-base font-semibold text-slate-900">
            No matching conferences found
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            No conferences matched your active search or track filters. Clear filters to view all
            available symposia.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-4 py-2 text-xs font-semibold bg-navy-900 text-white rounded-md hover:bg-navy-800"
          >
            Show All Conferences
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {conferences.map((conf) => (
            <ConferenceCard key={conf._id} conference={conf} />
          ))}
        </div>
      )}
    </div>
  );
}
