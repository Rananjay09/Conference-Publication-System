import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  FileCheck2,
  Users,
  Scale,
  BookMarked,
  Upload,
} from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import { useDemoRole } from '../../context/DemoRoleContext';
import ConferenceCard from '../../components/conference/ConferenceCard';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, daysRemainingLabel } from '../../utils/formatters';

const RESEARCH_AREAS = [
  {
    name: 'Artificial Intelligence',
    topics: 'Foundation models, multi-agent planning, neuro-symbolic reasoning',
  },
  {
    name: 'Machine Learning',
    topics: 'Federated optimization, deep learning theory, graph neural networks',
  },
  {
    name: 'Data Science',
    topics: 'Causal inference, streaming analytics, scalable data engineering',
  },
  {
    name: 'Software Engineering',
    topics: 'Microservice verification, automated program repair, empirical studies',
  },
  {
    name: 'Cybersecurity',
    topics: 'Zero-knowledge provenance, supply-chain security, privacy systems',
  },
  {
    name: 'Natural Language Processing',
    topics: 'Retrieval-augmented generation, grounding, safety evaluation',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Manuscript Submission',
    description:
      'Authors register paper metadata, co-authors, and upload an anonymized PDF manuscript to receive a unique Submission ID.',
    icon: Upload,
  },
  {
    step: '02',
    title: 'COI Check & Assignment',
    description:
      'The Conference Chair declares or reviews conflicts of interest and assigns Program Committee reviewers using expertise matching.',
    icon: Users,
  },
  {
    step: '03',
    title: 'Double-Blind Peer Review',
    description:
      'Reviewers score papers on 5 academic criteria, submit recommendations, review author rebuttals, and deliberate confidentially.',
    icon: FileCheck2,
  },
  {
    step: '04',
    title: 'Editorial Decision & Publication',
    description:
      'The Chair publishes final decisions with remarks, notifies authors automatically, and exports proceedings reports.',
    icon: Scale,
  },
];

export default function HomePage() {
  const [conferences, setConferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const { switchRole } = useDemoRole();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    conferenceService
      .getAll()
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
  }, []);

  const handleSubmitResearch = () => {
    switchRole('author');
    navigate('/dashboard/author/submit');
  };

  const upcomingConferences = conferences.filter((c) => c.status !== 'closed' && c.status !== 'archived');

  return (
    <div>
      {/* Hero Section with Realistic Academic Auditorium Photography */}
      <section className="relative bg-navy-950 text-white border-b border-navy-900">
        <div className="absolute inset-0">
          <img
            src="/assets/conference-hero.jpg"
            alt="Academic research conference seminar auditorium"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-navy-950/75" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-navy-800/90 text-slate-200 border border-navy-700 rounded">
              Academic Peer Review & Conference Portal
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              Discover. Research. Publish.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              Conference Publication System (CPS) is a unified academic platform for managing
              Calls for Papers, double-blind manuscript submissions, conflict-aware reviewer
              assignments, structured peer review, and proceedings decisions.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/conferences"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-white text-navy-950 hover:bg-slate-100 rounded-md transition-colors"
              >
                Explore Conferences
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleSubmitResearch}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-navy-800 hover:bg-navy-700 text-white border border-navy-600 rounded-md transition-colors"
              >
                Submit Your Research
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured & Upcoming Conferences */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Featured Academic Conferences
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Active conferences accepting submissions and conducting peer review
            </p>
          </div>
          <Link
            to="/conferences"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-800 hover:text-navy-600"
          >
            View all conferences
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 bg-white border border-slate-200 rounded-md animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {upcomingConferences.slice(0, 3).map((conf) => (
              <ConferenceCard key={conf._id} conference={conf} />
            ))}
          </div>
        )}
      </section>

      {/* Important Deadlines Table */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 mb-2">
            <CalendarClock className="w-5 h-5 text-navy-800" />
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Important Conference Deadlines
            </h2>
          </div>
          <p className="text-sm text-slate-600 mb-6">
            Key submission, peer review, notification, and camera-ready milestones across active tracks.
          </p>

          <div className="border border-slate-200 rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Conference
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Submission Deadline
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Review Due
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Notification
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Camera-Ready
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {upcomingConferences.map((conf) => (
                    <tr key={conf._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{conf.acronym}</p>
                        <p className="text-xs text-slate-500">{conf.title}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={conf.status} />
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <span className="font-medium text-slate-800 block">
                          {formatDate(conf.deadlines?.submission)}
                        </span>
                        <span className="text-xs text-slate-500">
                          {daysRemainingLabel(conf.deadlines?.submission)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700">
                        {formatDate(conf.deadlines?.review)}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700">
                        {formatDate(conf.deadlines?.notification)}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700">
                        {formatDate(conf.deadlines?.cameraReady)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/conferences/${conf._id}`}
                          className="text-xs font-semibold text-navy-800 hover:underline"
                        >
                          CFP & Submit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Research Areas */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-7">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Research Areas & Tracks</h2>
          <p className="text-sm text-slate-600 mt-1">
            Disciplines supported across our affiliated university symposia and technical tracks.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {RESEARCH_AREAS.map((area) => (
            <Link
              key={area.name}
              to={`/conferences?area=${encodeURIComponent(area.name)}`}
              className="bg-white border border-slate-200 rounded-md p-5 hover:border-navy-600/50 transition-colors block"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-navy-900">{area.name}</h3>
                <BookMarked className="w-4 h-4 text-navy-600" />
              </div>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{area.topics}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Paper Submission and Review Workflow */}
      <section className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-md overflow-hidden border border-slate-200 aspect-[4/3]">
                <img
                  src="/assets/university-research.jpg"
                  alt="University research library reading hall"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Supporting university researchers, reviewers, program chairs, and conference
                organizers in one auditable academic workflow.
              </p>
            </div>

            <div className="lg:col-span-7">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                How the Peer Review Lifecycle Works
              </h2>
              <p className="text-sm text-slate-600 mt-1 mb-6">
                Structured around standard academic governance practiced by Microsoft CMT,
                EasyChair, and OpenConf.
              </p>

              <div className="space-y-4">
                {WORKFLOW_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="flex items-start gap-4 p-4 rounded-md bg-slate-50 border border-slate-200"
                    >
                      <div className="w-9 h-9 rounded bg-navy-900 text-white flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-navy-700">STAGE {item.step}</span>
                          <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
