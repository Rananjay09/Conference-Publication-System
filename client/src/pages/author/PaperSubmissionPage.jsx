import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2, Upload, FileText, AlertCircle } from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import { submissionService } from '../../services/submissionService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import { formatFileSize } from '../../utils/formatters';

export default function PaperSubmissionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { activeUser, showToast } = useDemoRole();

  const [conferences, setConferences] = useState([]);
  const [selectedConferenceId, setSelectedConferenceId] = useState(
    searchParams.get('conferenceId') || ''
  );
  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [track, setTrack] = useState('');
  const [category, setCategory] = useState('Full Paper (8 pages)');
  const [authors, setAuthors] = useState([
    {
      name: activeUser?.name || 'Dr. Aarav Sharma',
      email: activeUser?.email || 'aarav.sharma@iitd.ac.in',
      affiliation: activeUser?.affiliation || 'IIT Delhi',
      isCorresponding: true,
    },
  ]);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    conferenceService.getAll().then((list) => {
      const openList = (list || []).filter((c) => c.status === 'open' || c.status === 'review');
      setConferences(openList);
      const initialId = searchParams.get('conferenceId') || openList[0]?._id || '';
      setSelectedConferenceId(initialId);
      const conf = openList.find((c) => c._id === initialId);
      if (conf) {
        setTrack(conf.tracks?.[0]?.name || conf.researchAreas?.[0] || '');
        setCategory(conf.paperCategories?.[0] || 'Full Paper (8 pages)');
      }
    });
  }, [searchParams]);

  useEffect(() => {
    if (activeUser && authors.length === 1 && !authors[0].name) {
      setAuthors([
        {
          name: activeUser.name,
          email: activeUser.email,
          affiliation: activeUser.affiliation,
          isCorresponding: true,
        },
      ]);
    }
  }, [activeUser]);

  const selectedConference = conferences.find((c) => c._id === selectedConferenceId);

  const handleConferenceChange = (confId) => {
    setSelectedConferenceId(confId);
    const conf = conferences.find((c) => c._id === confId);
    if (conf) {
      setTrack(conf.tracks?.[0]?.name || conf.researchAreas?.[0] || '');
      setCategory(conf.paperCategories?.[0] || 'Full Paper (8 pages)');
    }
  };

  const handleAddAuthor = () => {
    setAuthors((prev) => [
      ...prev,
      { name: '', email: '', affiliation: '', isCorresponding: false },
    ]);
  };

  const handleRemoveAuthor = (idx) => {
    if (authors.length <= 1) return;
    setAuthors((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAuthorChange = (idx, field, value) => {
    setAuthors((prev) =>
      prev.map((author, i) => (i === idx ? { ...author, [field]: value } : author))
    );
  };

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0];
    setFileError('');
    if (!picked) {
      setFile(null);
      return;
    }
    const isPdf =
      picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setFileError('Invalid file format. Only PDF (.pdf) manuscripts are accepted.');
      setFile(null);
      return;
    }
    if (picked.size > 15 * 1024 * 1024) {
      setFileError('File exceeds maximum allowed size of 15 MB.');
      setFile(null);
      return;
    }
    setFile(picked);
  };

  const failValidation = (msg) => {
    setErrorMsg(msg);
    showToast(msg, 'error');
  };

  const handleSubmit = async (saveAsDraft = false) => {
    setErrorMsg('');

    if (!selectedConferenceId) {
      failValidation('Please select a target conference.');
      return;
    }
    if (!title.trim() || !abstract.trim() || !track.trim()) {
      failValidation('Paper title, abstract, and research track are required.');
      return;
    }

    const validAuthors = authors.filter(
      (a) => a.name.trim() && a.email.trim() && a.affiliation.trim()
    );
    if (validAuthors.length === 0) {
      failValidation('Please provide complete details (name, email, affiliation) for at least one author.');
      return;
    }

    if (!saveAsDraft && !file) {
      failValidation('Please attach a PDF manuscript before submitting your paper (or save as Draft).');
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('conference', selectedConferenceId);
      formData.append('title', title.trim());
      formData.append('abstract', abstract.trim());
      formData.append(
        'keywords',
        JSON.stringify(
          keywordsText
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean)
        )
      );
      formData.append('track', track);
      formData.append('category', category);
      formData.append('authors', JSON.stringify(validAuthors));
      formData.append('saveAsDraft', String(saveAsDraft));
      if (file) {
        formData.append('manuscript', file);
      }

      const res = await submissionService.create(formData, (progressEvent) => {
        if (progressEvent.total) {
          const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(pct);
        }
      });

      showToast(res.message);
      navigate(`/dashboard/author/submissions/${res.data._id}`);
    } catch (err) {
      setErrorMsg(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const availableTracks = selectedConference?.tracks?.length
    ? selectedConference.tracks.map((t) => t.name)
    : ['Artificial Intelligence', 'Machine Learning', 'Data Science', 'Software Engineering', 'Cybersecurity'];

  const availableCategories = selectedConference?.paperCategories?.length
    ? selectedConference.paperCategories
    : ['Full Paper (8 pages)', 'Short Paper (4 pages)', 'Poster'];

  return (
    <div>
      <PageHeader
        title="Submit Research Paper"
        subtitle="Complete manuscript metadata, co-author records, and double-blind PDF upload."
        breadcrumbs={[
          { label: 'Author', to: '/dashboard/author' },
          { label: 'Submit Paper' },
        ]}
      />

      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-md bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="space-y-6 max-w-4xl">
        {/* Section 1: Paper Information */}
        <section className="bg-white border border-slate-200 rounded-md p-6">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
            1. Paper Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Conference *
              </label>
              <select
                value={selectedConferenceId}
                onChange={(e) => handleConferenceChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
              >
                {conferences.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.acronym} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paper Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Scalable Causal Graph Discovery for Distributed Microservices"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Research Track *
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
              >
                {availableTracks.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paper Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Abstract *
              </label>
              <textarea
                rows={5}
                value={abstract}
                onChange={(e) => setAbstract(e.target.value)}
                placeholder="Provide a concise 150–250 word summary of your research problem, methodology, and empirical findings..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keywords (comma-separated, used for reviewer expertise matching)
              </label>
              <input
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="Machine Learning, Neural Networks, Federated Learning"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-navy-600"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Author Information */}
        <section className="bg-white border border-slate-200 rounded-md p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                2. Author & Co-Author Information
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Primary and co-author details are used for proceedings and conflict-of-interest checks.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddAuthor}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-navy-800 bg-navy-50 hover:bg-navy-100 border border-navy-200 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Co-Author
            </button>
          </div>

          <div className="space-y-4">
            {authors.map((author, idx) => (
              <div
                key={idx}
                className="p-4 rounded bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    {idx === 0 ? 'Primary Author' : `Co-Author #${idx}`}
                  </span>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={author.isCorresponding}
                        onChange={(e) =>
                          handleAuthorChange(idx, 'isCorresponding', e.target.checked)
                        }
                      />
                      Corresponding
                    </label>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAuthor(idx)}
                        className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={author.name}
                    onChange={(e) => handleAuthorChange(idx, 'name', e.target.value)}
                    placeholder="Full Name *"
                    className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="email"
                    value={author.email}
                    onChange={(e) => handleAuthorChange(idx, 'email', e.target.value)}
                    placeholder="Email Address *"
                    className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={author.affiliation}
                    onChange={(e) => handleAuthorChange(idx, 'affiliation', e.target.value)}
                    placeholder="University / Affiliation *"
                    className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Manuscript Upload */}
        <section className="bg-white border border-slate-200 rounded-md p-6">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-4">
            3. Manuscript Upload (PDF)
          </h2>

          <label className="block border-2 border-dashed border-slate-300 hover:border-navy-600 rounded-md p-6 text-center cursor-pointer bg-slate-50 transition-colors">
            <Upload className="w-7 h-7 text-navy-700 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-800">
              Click to select anonymized PDF manuscript
            </p>
            <p className="text-xs text-slate-500 mt-1">
              PDF format only (.pdf) · Maximum size 15 MB · Omit author names from manuscript text
            </p>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {fileError && (
            <p className="mt-2 text-xs text-red-700 font-medium">{fileError}</p>
          )}

          {file && (
            <div className="mt-3 p-3 bg-navy-50 border border-navy-200 rounded-md flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-navy-900 font-medium">
                <FileText className="w-4 h-4" />
                <span>{file.name}</span>
                <span className="text-slate-500">({formatFileSize(file.size)})</span>
              </div>
              <button
                type="button"
                onClick={() => setFile(null)}
                className="text-red-700 hover:underline font-medium"
              >
                Remove
              </button>
            </div>
          )}

          {submitting && uploadProgress > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-slate-600 mb-1">
                <span>Uploading manuscript...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded overflow-hidden">
                <div
                  className="h-full bg-navy-800 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </section>

        {/* Section 4: Actions */}
        {errorMsg && (
          <div className="p-3.5 rounded-md bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard/author')}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(true)}
            disabled={submitting}
            className="px-4 py-2 text-sm font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md disabled:opacity-50"
          >
            Save as Draft (Private)
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={submitting}
            className="px-5 py-2 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Paper for Review'}
          </button>
        </div>
      </div>
    </div>
  );
}
