import { Link } from 'react-router-dom';
import { BookOpenCheck } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-navy-900 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white">
              <div className="w-8 h-8 rounded bg-navy-800 flex items-center justify-center">
                <BookOpenCheck className="w-4 h-4" />
              </div>
              <span className="font-semibold text-base">Conference Publication System (CPS)</span>
            </div>
            <p className="mt-3 text-sm text-slate-400 max-w-md leading-relaxed">
              An integrated academic peer-review and conference management platform supporting Call
              for Papers, manuscript submissions, conflict-aware reviewer assignment, committee
              deliberation, and editorial decisions.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Portal Navigation
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/conferences" className="hover:text-white">
                  Browse Conferences
                </Link>
              </li>
              <li>
                <Link to="/call-for-papers" className="hover:text-white">
                  Call for Papers
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white">
                  About CPS Workflow
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  Committee Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Demo Workspaces
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/dashboard/author" className="hover:text-white">
                  Author Portal
                </Link>
              </li>
              <li>
                <Link to="/dashboard/reviewer" className="hover:text-white">
                  Reviewer Console
                </Link>
              </li>
              <li>
                <Link to="/dashboard/chair" className="hover:text-white">
                  Program Chair Desk
                </Link>
              </li>
              <li>
                <Link to="/dashboard/organizer" className="hover:text-white">
                  Organizer & Reports
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-navy-900 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} Conference Publication System — Software Engineering PBL</span>
          <span>MERN Stack Academic Prototype · Double-Blind Peer Review Workflow</span>
        </div>
      </div>
    </footer>
  );
}
