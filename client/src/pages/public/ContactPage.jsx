import { useState } from 'react';
import { Mail, Building2, Clock, Send } from 'lucide-react';
import { useDemoRole } from '../../context/DemoRoleContext';

export default function ContactPage() {
  const { showToast } = useDemoRole();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: 'Submission Inquiry',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      showToast('Please complete all required inquiry fields.', 'error');
      return;
    }
    setSubmitted(true);
    showToast('Your support inquiry has been logged for the Program Secretariat.');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 border-b border-slate-200 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Committee & Technical Support
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Reach the Conference Secretariat for submission, conflict-of-interest, or proceedings queries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-md p-5">
            <div className="flex items-center gap-2.5 text-navy-900 font-semibold text-sm">
              <Building2 className="w-4 h-4" />
              Academic Secretariat Office
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Department of Computer Science & Engineering, Academic Research Block, University
              Consortium Campus.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-md p-5">
            <div className="flex items-center gap-2.5 text-navy-900 font-semibold text-sm">
              <Mail className="w-4 h-4" />
              Editorial Helpdesk
            </div>
            <p className="text-xs text-slate-600 mt-2">secretariat@cps-academic.org</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-md p-5">
            <div className="flex items-center gap-2.5 text-navy-900 font-semibold text-sm">
              <Clock className="w-4 h-4" />
              Response Hours
            </div>
            <p className="text-xs text-slate-600 mt-2">Monday – Friday, 09:00 – 18:00 UTC</p>
          </div>
        </div>

        <div className="md:col-span-7 bg-white border border-slate-200 rounded-md p-6">
          {submitted ? (
            <div className="py-10 text-center">
              <h2 className="text-lg font-semibold text-slate-900">Inquiry Received</h2>
              <p className="text-sm text-slate-600 mt-2">
                Thank you, {form.name}. The Conference Secretariat will respond to {form.email}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setForm({ name: '', email: '', subject: 'Submission Inquiry', message: '' });
                }}
                className="mt-5 px-4 py-2 text-xs font-semibold bg-navy-900 text-white rounded-md"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
                  placeholder="Dr. Jane Doe"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Institutional Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
                  placeholder="j.doe@university.edu"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Inquiry Topic
                </label>
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-navy-600"
                >
                  <option>Submission Inquiry</option>
                  <option>Conflict of Interest Disclosure</option>
                  <option>Reviewer Account / Expertise</option>
                  <option>Camera-Ready Proceedings</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message *
                </label>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
                  placeholder="Include your Submission ID or Conference Acronym if applicable..."
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
              >
                <Send className="w-4 h-4" />
                Submit Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
