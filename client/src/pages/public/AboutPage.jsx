import { ShieldCheck, Users, FileCheck2, BarChart3 } from 'lucide-react';

export default function AboutPage() {
  const pillars = [
    {
      icon: FileCheck2,
      title: 'Double-Blind Peer Review',
      text: 'Reviewer identities remain hidden from authors during review and rebuttal, preventing institutional or personal bias.',
    },
    {
      icon: ShieldCheck,
      title: 'Conflict of Interest Governance',
      text: 'Both reviewers and Program Chairs can record COIs; the assignment engine strictly blocks conflicted reviewer assignments.',
    },
    {
      icon: Users,
      title: 'Explainable Expertise Matching',
      text: 'Keyword and track overlap algorithms assist Program Chairs in selecting qualified reviewers while keeping final control human-led.',
    },
    {
      icon: BarChart3,
      title: 'Full Auditability & Reporting',
      text: 'Every paper submission, manuscript upload, review lock, and published editorial decision is captured in an immutable audit log.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-12">
        <div className="lg:col-span-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-navy-700">
            About the Platform
          </span>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight mt-2">
            Academic Conference Governance, Built for Clarity
          </h1>
          <p className="text-sm text-slate-600 mt-4 leading-relaxed">
            The Conference Publication System (CPS) is a Software Engineering PBL platform designed
            around the established workflows of Microsoft CMT, EasyChair, and OpenConf. It bridges
            the complete lifecycle from Call for Papers publication to camera-ready proceedings.
          </p>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            Five distinct user roles—Author, Reviewer, Conference Chair, Organizer, and
            Administrator—collaborate within a single MongoDB-backed REST architecture with
            in-app notifications and CSV reporting.
          </p>
        </div>
        <div className="lg:col-span-6">
          <img
            src="/assets/software-engineering.jpg"
            alt="University library building"
            className="w-full h-72 object-cover rounded-md border border-slate-200"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className="bg-white border border-slate-200 rounded-md p-6">
              <div className="w-9 h-9 rounded bg-navy-50 text-navy-900 flex items-center justify-center mb-3">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">{p.title}</h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{p.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
