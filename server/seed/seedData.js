const path = require('path');
const User = require('../models/User');
const Conference = require('../models/Conference');
const Submission = require('../models/Submission');
const ReviewerAssignment = require('../models/ReviewerAssignment');
const Review = require('../models/Review');
const ConflictOfInterest = require('../models/ConflictOfInterest');
const DiscussionMessage = require('../models/DiscussionMessage');
const Rebuttal = require('../models/Rebuttal');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const { ensureSamplePdfFile } = require('../utils/samplePdfGenerator');

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const seedDatabaseData = async ({ reset = true } = {}) => {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Conference.deleteMany({}),
      Submission.deleteMany({}),
      ReviewerAssignment.deleteMany({}),
      Review.deleteMany({}),
      ConflictOfInterest.deleteMany({}),
      DiscussionMessage.deleteMany({}),
      Rebuttal.deleteMany({}),
      Notification.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  }

  // 1. Create Demo Profiles & Additional Reviewers/Authors
  const users = await User.insertMany([
    {
      name: 'Dr. Aarav Sharma',
      email: 'aarav.sharma@iitd.ac.in',
      affiliation: 'Indian Institute of Technology Delhi',
      department: 'Department of Computer Science & Engineering',
      bio: 'Associate Professor researching trustworthy machine learning, federated optimization, and interpretable neural architectures.',
      researchInterests: ['Machine Learning', 'Neural Networks', 'Federated Learning', 'Explainable AI'],
      role: 'author',
      isActive: true,
      isDemoProfile: true,
    },
    {
      name: 'Prof. Elena Vance',
      email: 'elena.vance@ethz.ch',
      affiliation: 'ETH Zurich',
      department: 'Institute for Machine Learning',
      bio: 'Senior Program Committee member specializing in deep learning theory, graph neural networks, and automated reasoning.',
      researchInterests: ['Artificial Intelligence', 'Machine Learning', 'Neural Networks', 'Deep Learning', 'Graph Neural Networks'],
      role: 'reviewer',
      isActive: true,
      isDemoProfile: true,
    },
    {
      name: 'Prof. Vikram Mehta',
      email: 'vikram.mehta@nus.edu.sg',
      affiliation: 'National University of Singapore',
      department: 'School of Computing',
      bio: 'General Program Chair overseeing peer review rigor, conflict resolution, and technical track coordination.',
      researchInterests: ['Artificial Intelligence', 'Software Engineering', 'Distributed Systems'],
      role: 'chair',
      isActive: true,
      isDemoProfile: true,
    },
    {
      name: 'Dr. Sophia Chen',
      email: 'sophia.chen@stanford.edu',
      affiliation: 'Stanford University',
      department: 'Office of Academic Symposia',
      bio: 'Conference Organizer responsible for CFP publication, submission tracks, schedules, and proceedings preparation.',
      researchInterests: ['Data Science', 'Academic Publishing', 'Human-Computer Interaction'],
      role: 'organizer',
      isActive: true,
      isDemoProfile: true,
    },
    {
      name: 'Marcus Reid',
      email: 'marcus.reid@cps-academic.org',
      affiliation: 'CPS Academic Governance Consortium',
      department: 'Platform Administration & Security',
      bio: 'System Administrator managing institutional accounts, role permissions, and compliance audit trails.',
      researchInterests: ['Cybersecurity', 'Governance', 'System Administration'],
      role: 'admin',
      isActive: true,
      isDemoProfile: true,
    },
    // Additional Reviewers (total 5+ reviewers with diverse research expertise)
    {
      name: 'Dr. Priya Nair',
      email: 'priya.nair@iisc.ac.in',
      affiliation: 'Indian Institute of Science (IISc Bengaluru)',
      department: 'Department of Computer Science & Automation',
      bio: 'Cryptography and systems security researcher focusing on zero-knowledge proofs and post-quantum protocols.',
      researchInterests: ['Cybersecurity', 'Cryptography', 'Zero-Knowledge Proofs', 'Network Security', 'Privacy'],
      role: 'reviewer',
      isActive: true,
      isDemoProfile: false,
    },
    {
      name: 'Dr. Lucas Weber',
      email: 'lucas.weber@tum.de',
      affiliation: 'Technical University of Munich',
      department: 'Chair of Software Engineering',
      bio: 'Researcher in empirical software engineering, static analysis, microservice reliability, and formal verification.',
      researchInterests: ['Software Engineering', 'Microservices', 'Static Analysis', 'Formal Verification', 'DevOps'],
      role: 'reviewer',
      isActive: true,
      isDemoProfile: false,
    },
    {
      name: 'Dr. Hannah Brooks',
      email: 'hannah.brooks@mit.edu',
      affiliation: 'Massachusetts Institute of Technology',
      department: 'CSAIL — Data Systems Group',
      bio: 'Assistant Professor working on scalable data lakes, streaming query optimization, and causal data science.',
      researchInterests: ['Data Science', 'Big Data', 'Query Optimization', 'Causal Inference', 'Machine Learning'],
      role: 'reviewer',
      isActive: true,
      isDemoProfile: false,
    },
    {
      name: 'Dr. Kenji Takahashi',
      email: 'k.takahashi@u-tokyo.ac.jp',
      affiliation: 'University of Tokyo',
      department: 'Graduate School of Information Science',
      bio: 'Specialist in natural language processing, alignment of large language models, and AI safety evaluation.',
      researchInterests: ['Artificial Intelligence', 'Natural Language Processing', 'Large Language Models', 'AI Safety'],
      role: 'reviewer',
      isActive: true,
      isDemoProfile: false,
    },
    // Additional Author for variety & Admin table
    {
      name: 'Dr. Maya Patel',
      email: 'maya.patel@utoronto.ca',
      affiliation: 'University of Toronto',
      department: 'Department of Electrical & Computer Engineering',
      bio: 'Researcher in edge intelligence and privacy-preserving healthcare analytics.',
      researchInterests: ['Data Science', 'Machine Learning', 'Healthcare AI'],
      role: 'author',
      isActive: true,
      isDemoProfile: false,
    },
    {
      name: 'Dr. Daniel Okafor',
      email: 'd.okafor@imperial.ac.uk',
      affiliation: 'Imperial College London',
      department: 'Department of Computing',
      bio: 'Postdoctoral fellow studying distributed consensus and resilient cloud architectures.',
      researchInterests: ['Software Engineering', 'Cybersecurity', 'Distributed Systems'],
      role: 'author',
      isActive: false,
      isDemoProfile: false,
    },
  ]);

  const [
    demoAuthor,
    demoReviewer,
    demoChair,
    demoOrganizer,
    demoAdmin,
    revPriya,
    revLucas,
    revHannah,
    revKenji,
    authorMaya,
  ] = users;

  // 2. Create 4 Conferences (3 active/upcoming + 1 past for full filter coverage)
  const conferences = await Conference.insertMany([
    {
      title: 'International Conference on Artificial Intelligence',
      acronym: 'ICAI 2027',
      description:
        'ICAI 2027 convenes leading researchers, practitioners, and doctoral scholars to advance foundational theory, neural architectures, multi-agent reasoning, and responsible deployment of artificial intelligence systems.',
      bannerImage: '/assets/ai-conference.jpg',
      organizer: demoOrganizer._id,
      chair: demoChair._id,
      institution: 'Stanford Institute for Human-Centered AI & NUS Computing',
      venue: 'Zurich Convention & Academic Center, Switzerland',
      startDate: daysFromNow(120),
      endDate: daysFromNow(123),
      status: 'open',
      researchAreas: ['Artificial Intelligence', 'Machine Learning', 'Natural Language Processing', 'Cybersecurity'],
      tracks: [
        { name: 'Artificial Intelligence', description: 'Knowledge representation, planning, and multi-agent reasoning' },
        { name: 'Machine Learning', description: 'Deep learning, federated optimization, and generalization theory' },
        { name: 'Natural Language Processing', description: 'Large language models, grounding, and multilingual systems' },
        { name: 'AI Safety & Cybersecurity', description: 'Adversarial robustness, alignment, and privacy-preserving AI' },
      ],
      paperCategories: ['Full Paper (8 pages)', 'Short Paper (4 pages)', 'Extended Abstract / Poster'],
      deadlines: {
        submission: daysFromNow(32),
        review: daysFromNow(60),
        notification: daysFromNow(78),
        cameraReady: daysFromNow(95),
      },
      callForPapers: {
        overview:
          'We invite original, unpublished research contributions advancing the state of the art in artificial intelligence and machine learning. All submissions undergo rigorous double-blind peer review by at least two Program Committee experts.',
        guidelines:
          'Submissions must be anonymized (no author names or affiliations in the PDF), formatted in standard IEEE two-column style, and accompanied by a structured abstract of 150–250 words.',
        formattingRules: 'PDF format only, max 15 MB, double-blind anonymous manuscript, 8 pages max for Full Papers.',
        topics: [
          'Foundation Models & Alignment',
          'Federated & Privacy-Preserving Learning',
          'Graph Neural Networks',
          'Explainable & Trustworthy AI',
          'Adversarial Robustness',
        ],
        isPublished: true,
      },
      isFeatured: true,
    },
    {
      title: 'International Conference on Data Science',
      acronym: 'ICDS 2027',
      description:
        'ICDS 2027 is a premier forum for statistical learning, scalable data engineering, causal inference, and high-impact domain applications across scientific computing and urban systems.',
      bannerImage: '/assets/data-science.jpg',
      organizer: demoOrganizer._id,
      chair: demoChair._id,
      institution: 'MIT CSAIL & ETH Data Science Consortium',
      venue: 'Boston University Photonics Auditorium, USA',
      startDate: daysFromNow(145),
      endDate: daysFromNow(148),
      status: 'open',
      researchAreas: ['Data Science', 'Machine Learning', 'Cybersecurity'],
      tracks: [
        { name: 'Data Science', description: 'Exploratory analytics, causal discovery, and statistical modeling' },
        { name: 'Big Data Systems', description: 'Distributed query engines, lakehouse storage, and streaming pipelines' },
        { name: 'Machine Learning', description: 'Time-series forecasting, anomaly detection, and tabular learning' },
      ],
      paperCategories: ['Full Paper (8 pages)', 'Short Paper (4 pages)', 'Industry Case Study'],
      deadlines: {
        submission: daysFromNow(45),
        review: daysFromNow(75),
        notification: daysFromNow(92),
        cameraReady: daysFromNow(115),
      },
      callForPapers: {
        overview:
          'ICDS 2027 welcomes methodological, systems, and applied data science papers that demonstrate reproducibility, statistical rigor, and measurable real-world impact.',
        guidelines:
          'Authors are encouraged to include dataset provenance, ablation studies, and reproducibility checklists in the appendix.',
        formattingRules: 'PDF format only, max 15 MB, ACM/IEEE double-column template.',
        topics: [
          'Causal Inference & Observational Studies',
          'Streaming Data Engineering',
          'Graph Analytics at Scale',
          'Privacy-Preserving Data Publishing',
        ],
        isPublished: true,
      },
      isFeatured: true,
    },
    {
      title: 'International Conference on Software Engineering',
      acronym: 'ICSE-Symp 2027',
      description:
        'ICSE-Symp 2027 brings together software engineering researchers and systems architects to explore program verification, AI-assisted development, cloud-native resilience, and secure DevSecOps pipelines.',
      bannerImage: '/assets/software-engineering.jpg',
      organizer: demoOrganizer._id,
      chair: demoChair._id,
      institution: 'Technical University of Munich & IIT Delhi',
      venue: 'Munich Science Congress Hall, Germany',
      startDate: daysFromNow(85),
      endDate: daysFromNow(88),
      status: 'review',
      researchAreas: ['Software Engineering', 'Cybersecurity', 'Artificial Intelligence'],
      tracks: [
        { name: 'Software Engineering', description: 'Requirements, architecture, testing, and empirical studies' },
        { name: 'Cybersecurity', description: 'Supply-chain security, vulnerability detection, and zero-trust architectures' },
        { name: 'AI for Software Engineering', description: 'Automated program repair, code synthesis, and test generation' },
      ],
      paperCategories: ['Full Paper (8 pages)', 'Short Paper (4 pages)', 'Tool Demo Paper'],
      deadlines: {
        submission: daysFromNow(-5),
        review: daysFromNow(18),
        notification: daysFromNow(36),
        cameraReady: daysFromNow(58),
      },
      callForPapers: {
        overview:
          'Submissions are currently in the double-blind peer review and rebuttal phase. Authors may respond to reviewer critiques during the rebuttal window.',
        guidelines:
          'Tool demo papers must include a concise architecture overview and evaluation benchmark.',
        formattingRules: 'PDF format only, max 15 MB, IEEE Conference Proceedings layout.',
        topics: [
          'Microservice Fault Localization',
          'Automated Program Repair',
          'Software Supply Chain Security',
          'Formal Verification of Distributed Protocols',
        ],
        isPublished: true,
      },
      isFeatured: true,
    },
    {
      title: 'International Symposium on Computational Systems',
      acronym: 'ISCS 2025',
      description:
        'Past flagship symposium covering foundational algorithms, high-performance computing, and academic publishing standards.',
      bannerImage: '/assets/university-research.jpg',
      organizer: demoOrganizer._id,
      chair: demoChair._id,
      institution: 'University of Tokyo Academic Press',
      venue: 'Tokyo International Forum, Japan',
      startDate: daysFromNow(-180),
      endDate: daysFromNow(-177),
      status: 'closed',
      researchAreas: ['Software Engineering', 'Data Science'],
      tracks: [
        { name: 'Software Engineering', description: 'Systems reliability and testing' },
        { name: 'Data Science', description: 'Scientific data pipelines' },
      ],
      paperCategories: ['Full Paper (8 pages)', 'Short Paper (4 pages)'],
      deadlines: {
        submission: daysFromNow(-240),
        review: daysFromNow(-215),
        notification: daysFromNow(-200),
        cameraReady: daysFromNow(-190),
      },
      callForPapers: {
        overview: 'Concluded proceedings archive for ISCS 2025.',
        guidelines: 'Closed for new submissions.',
        formattingRules: 'Archived proceedings.',
        topics: ['High-Performance Computing', 'Scientific Workflows'],
        isPublished: true,
      },
      isFeatured: false,
    },
  ]);

  const [confICAI, confICDS, confICSE] = conferences;
  const uploadsDir = path.join(__dirname, '..', 'uploads');

  // 3. Create 9 Realistic Submissions with real generated sample PDFs
  const rawSubs = [
    {
      submissionId: 'CPS-2027-ICAI-001',
      conference: confICAI._id,
      primaryAuthor: demoAuthor._id,
      authors: [
        { name: 'Dr. Aarav Sharma', email: 'aarav.sharma@iitd.ac.in', affiliation: 'IIT Delhi', isCorresponding: true },
        { name: 'Rohan Verma', email: 'rohan.verma@iitd.ac.in', affiliation: 'IIT Delhi', isCorresponding: false },
      ],
      title: 'Byzantine-Resilient Federated Learning with Adaptive Gradient Compression',
      abstract:
        'Federated learning across heterogeneous edge nodes suffers from communication bottlenecks and poisoning attacks. We propose FedAGC, an adaptive sparsification and geometric-median aggregation framework that achieves 3.4x communication reduction while preserving convergence under up to 30% Byzantine participants.',
      keywords: ['Machine Learning', 'Neural Networks', 'Federated Learning', 'Byzantine Robustness'],
      track: 'Machine Learning',
      category: 'Full Paper (8 pages)',
      status: 'under_review',
      rebuttalAllowed: true,
      submittedAt: daysFromNow(-12),
    },
    {
      submissionId: 'CPS-2027-ICAI-002',
      conference: confICAI._id,
      primaryAuthor: demoAuthor._id,
      authors: [
        { name: 'Dr. Aarav Sharma', email: 'aarav.sharma@iitd.ac.in', affiliation: 'IIT Delhi', isCorresponding: true },
        { name: 'Ananya Rao', email: 'ananya.rao@iiit.ac.in', affiliation: 'IIIT Hyderabad', isCorresponding: false },
      ],
      title: 'Neuro-Symbolic Verification for Safety-Critical Multi-Agent Planning',
      abstract:
        'Autonomous multi-agent planners often violate temporal safety invariants in unseen environments. This work integrates differentiable graph neural policies with a bounded SMT verifier, guaranteeing zero constraint violations across four cooperative navigation benchmarks.',
      keywords: ['Artificial Intelligence', 'Graph Neural Networks', 'Formal Verification', 'AI Safety'],
      track: 'Artificial Intelligence',
      category: 'Full Paper (8 pages)',
      status: 'accepted',
      decision: {
        outcome: 'accepted',
        remarks: 'Strong theoretical guarantees paired with compelling empirical ablation studies. Recommended for oral presentation.',
        averageScore: 4.6,
        decidedBy: demoChair._id,
        decidedAt: daysFromNow(-2),
        isPublished: true,
      },
      rebuttalAllowed: false,
      submittedAt: daysFromNow(-28),
    },
    {
      submissionId: 'CPS-2027-ICSE-001',
      conference: confICSE._id,
      primaryAuthor: demoAuthor._id,
      authors: [
        { name: 'Dr. Aarav Sharma', email: 'aarav.sharma@iitd.ac.in', affiliation: 'IIT Delhi', isCorresponding: true },
      ],
      title: 'Automated Root-Cause Localization in Microservice Traces Using Causal Graphs',
      abstract:
        'Modern cloud-native applications generate millions of distributed spans per minute. We introduce TraceCause, a lightweight causal discovery pipeline that pinpoints cascading latency faults within 400 milliseconds using structural equation models.',
      keywords: ['Software Engineering', 'Microservices', 'Causal Inference', 'Distributed Systems'],
      track: 'Software Engineering',
      category: 'Full Paper (8 pages)',
      status: 'accepted_with_revision',
      decision: {
        outcome: 'accepted_with_revision',
        remarks: 'Promising approach; please include comparison against two recent GNN-based trace analyzers in the camera-ready revision.',
        averageScore: 3.9,
        decidedBy: demoChair._id,
        decidedAt: daysFromNow(-1),
        isPublished: true,
      },
      rebuttalAllowed: true,
      submittedAt: daysFromNow(-22),
    },
    {
      submissionId: 'CPS-2027-ICDS-001',
      conference: confICDS._id,
      primaryAuthor: demoAuthor._id,
      authors: [
        { name: 'Dr. Aarav Sharma', email: 'aarav.sharma@iitd.ac.in', affiliation: 'IIT Delhi', isCorresponding: true },
        { name: 'Dr. Maya Patel', email: 'maya.patel@utoronto.ca', affiliation: 'University of Toronto', isCorresponding: false },
      ],
      title: 'Privacy-Preserving Streaming Query Optimization for Clinical Telemetry',
      abstract:
        'Continuous hospital telemetry requires low-latency analytical queries without leaking patient identities. We design a differentially private sketch-based operator that bounds privacy loss while maintaining sub-second p99 query latency.',
      keywords: ['Data Science', 'Big Data', 'Privacy', 'Query Optimization'],
      track: 'Data Science',
      category: 'Short Paper (4 pages)',
      status: 'submitted',
      rebuttalAllowed: true,
      submittedAt: daysFromNow(-3),
    },
    {
      submissionId: 'CPS-2027-ICAI-003',
      conference: confICAI._id,
      primaryAuthor: authorMaya._id,
      authors: [
        { name: 'Dr. Maya Patel', email: 'maya.patel@utoronto.ca', affiliation: 'University of Toronto', isCorresponding: true },
      ],
      title: 'Hallucination Mitigation in Retrieval-Augmented Biomedical Language Models',
      abstract:
        'Clinical question-answering models risk fabricating citation spans. We propose a calibrated entailment verifier that rejects unsupported claims during decoding, lowering factual error rates by 41% on PubMedQA.',
      keywords: ['Natural Language Processing', 'Large Language Models', 'Artificial Intelligence', 'AI Safety'],
      track: 'Natural Language Processing',
      category: 'Full Paper (8 pages)',
      status: 'under_review',
      rebuttalAllowed: true,
      submittedAt: daysFromNow(-10),
    },
    {
      submissionId: 'CPS-2027-ICAI-004',
      conference: confICAI._id,
      primaryAuthor: authorMaya._id,
      authors: [
        { name: 'Dr. Maya Patel', email: 'maya.patel@utoronto.ca', affiliation: 'University of Toronto', isCorresponding: true },
        { name: 'Prof. Elena Vance', email: 'elena.vance@ethz.ch', affiliation: 'ETH Zurich', isCorresponding: false },
      ],
      title: 'Sparse Mixture-of-Experts Routing Under Non-Stationary Domain Shift',
      abstract:
        'Mixture-of-Experts models degrade rapidly when test distributions drift from pretraining clusters. We present an entropy-regularized router with online capacity rebalancing.',
      keywords: ['Machine Learning', 'Neural Networks', 'Deep Learning'],
      track: 'Machine Learning',
      category: 'Full Paper (8 pages)',
      status: 'submitted',
      rebuttalAllowed: true,
      submittedAt: daysFromNow(-6),
    },
    {
      submissionId: 'CPS-2027-ICSE-002',
      conference: confICSE._id,
      primaryAuthor: authorMaya._id,
      authors: [
        { name: 'Dr. Maya Patel', email: 'maya.patel@utoronto.ca', affiliation: 'University of Toronto', isCorresponding: true },
      ],
      title: 'Zero-Knowledge Provenance Attestation for Open-Source Build Pipelines',
      abstract:
        'Software supply chain attacks exploit opaque CI/CD runners. We implement zkSLSA, a succinct zero-knowledge build attestation protocol verifiable in 12 milliseconds without exposing proprietary build flags.',
      keywords: ['Cybersecurity', 'Zero-Knowledge Proofs', 'Cryptography', 'DevOps'],
      track: 'Cybersecurity',
      category: 'Full Paper (8 pages)',
      status: 'under_review',
      rebuttalAllowed: true,
      submittedAt: daysFromNow(-15),
    },
    {
      submissionId: 'CPS-2027-ICSE-003',
      conference: confICSE._id,
      primaryAuthor: authorMaya._id,
      authors: [
        { name: 'Dr. Maya Patel', email: 'maya.patel@utoronto.ca', affiliation: 'University of Toronto', isCorresponding: true },
      ],
      title: 'Heuristic Mutation Testing for Legacy Monolithic Cobol Services',
      abstract:
        'An empirical case study applying static slicing heuristics to reduce mutation testing overhead on legacy banking software.',
      keywords: ['Software Engineering', 'Static Analysis', 'DevOps'],
      track: 'Software Engineering',
      category: 'Short Paper (4 pages)',
      status: 'rejected',
      decision: {
        outcome: 'rejected',
        remarks: 'Evaluation dataset is too small to substantiate the generalization claims. Reviewers suggest expanding to at least three open-source industrial benchmarks.',
        averageScore: 2.1,
        decidedBy: demoChair._id,
        decidedAt: daysFromNow(-2),
        isPublished: true,
      },
      rebuttalAllowed: false,
      submittedAt: daysFromNow(-26),
    },
    {
      submissionId: 'CPS-2027-ICDS-002',
      conference: confICDS._id,
      primaryAuthor: demoAuthor._id,
      authors: [
        { name: 'Dr. Aarav Sharma', email: 'aarav.sharma@iitd.ac.in', affiliation: 'IIT Delhi', isCorresponding: true },
      ],
      title: 'Preliminary Draft: Scalable Tensor Decomposition on Heterogeneous GPUs',
      abstract:
        'Working draft investigating memory-efficient Tucker decomposition kernels across multi-node GPU clusters.',
      keywords: ['Data Science', 'Big Data', 'Machine Learning'],
      track: 'Big Data Systems',
      category: 'Short Paper (4 pages)',
      status: 'draft',
      rebuttalAllowed: false,
      submittedAt: daysFromNow(-1),
    },
  ];

  for (const sub of rawSubs) {
    const filename = `${sub.submissionId.toLowerCase()}.pdf`;
    const size = ensureSamplePdfFile(uploadsDir, filename, sub);
    sub.manuscript = {
      filename,
      originalName: `${sub.submissionId}-manuscript.pdf`,
      mimeType: 'application/pdf',
      size,
      url: `/uploads/${filename}`,
      uploadedAt: sub.submittedAt,
    };
    sub.versions = [
      {
        versionNumber: 1,
        filename,
        originalName: `${sub.submissionId}-manuscript.pdf`,
        size,
        url: `/uploads/${filename}`,
        notes: 'Initial manuscript upload',
        uploadedAt: sub.submittedAt,
        uploadedBy: sub.primaryAuthor,
      },
    ];
  }

  const submissions = await Submission.insertMany(rawSubs);
  const [
    subICAI001,
    subICAI002,
    subICSE001,
    subICDS001,
    subICAI003,
    subICAI004,
    subICSE002,
    subICSE003,
  ] = submissions;

  // 4. Reviewer Assignments
  const assignments = await ReviewerAssignment.insertMany([
    // CPS-2027-ICAI-001 -> assigned to Demo Reviewer (Elena) [in_progress] & Hannah [completed]
    {
      submission: subICAI001._id,
      conference: confICAI._id,
      reviewer: demoReviewer._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'in_progress',
      assignedAt: daysFromNow(-9),
      respondedAt: daysFromNow(-8),
      deadline: confICAI.deadlines.review,
    },
    {
      submission: subICAI001._id,
      conference: confICAI._id,
      reviewer: revHannah._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'completed',
      assignedAt: daysFromNow(-9),
      respondedAt: daysFromNow(-8),
      deadline: confICAI.deadlines.review,
    },
    // CPS-2027-ICAI-002 (accepted) -> Elena & Kenji [both completed]
    {
      submission: subICAI002._id,
      conference: confICAI._id,
      reviewer: demoReviewer._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'completed',
      assignedAt: daysFromNow(-24),
      respondedAt: daysFromNow(-23),
      deadline: confICAI.deadlines.review,
    },
    {
      submission: subICAI002._id,
      conference: confICAI._id,
      reviewer: revKenji._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'completed',
      assignedAt: daysFromNow(-24),
      respondedAt: daysFromNow(-22),
      deadline: confICAI.deadlines.review,
    },
    // CPS-2027-ICAI-003 -> Elena [invited, pending response!] & Kenji [completed]
    {
      submission: subICAI003._id,
      conference: confICAI._id,
      reviewer: demoReviewer._id,
      assignedBy: demoChair._id,
      invitationStatus: 'invited',
      reviewStatus: 'pending',
      assignedAt: daysFromNow(-2),
      deadline: confICAI.deadlines.review,
    },
    {
      submission: subICAI003._id,
      conference: confICAI._id,
      reviewer: revKenji._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'completed',
      assignedAt: daysFromNow(-7),
      respondedAt: daysFromNow(-6),
      deadline: confICAI.deadlines.review,
    },
    // CPS-2027-ICSE-001 (accepted with revision) -> Lucas & Elena [completed]
    {
      submission: subICSE001._id,
      conference: confICSE._id,
      reviewer: revLucas._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'completed',
      assignedAt: daysFromNow(-18),
      respondedAt: daysFromNow(-17),
      deadline: confICSE.deadlines.review,
    },
    {
      submission: subICSE001._id,
      conference: confICSE._id,
      reviewer: demoReviewer._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'completed',
      assignedAt: daysFromNow(-18),
      respondedAt: daysFromNow(-17),
      deadline: confICSE.deadlines.review,
    },
    // CPS-2027-ICSE-002 -> Priya [accepted, pending]
    {
      submission: subICSE002._id,
      conference: confICSE._id,
      reviewer: revPriya._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'pending',
      assignedAt: daysFromNow(-5),
      respondedAt: daysFromNow(-4),
      deadline: confICSE.deadlines.review,
    },
    // CPS-2027-ICSE-003 (rejected) -> Lucas [completed]
    {
      submission: subICSE003._id,
      conference: confICSE._id,
      reviewer: revLucas._id,
      assignedBy: demoChair._id,
      invitationStatus: 'accepted',
      reviewStatus: 'completed',
      assignedAt: daysFromNow(-20),
      respondedAt: daysFromNow(-19),
      deadline: confICSE.deadlines.review,
    },
  ]);

  // 5. Reviews (both draft and submitted)
  await Review.insertMany([
    {
      assignment: assignments[0]._id,
      submission: subICAI001._id,
      conference: confICAI._id,
      reviewer: demoReviewer._id,
      scores: {
        originality: 4,
        technicalQuality: 4,
        relevance: 5,
        clarity: 4,
        presentationQuality: 4,
      },
      overallScore: 4.2,
      recommendation: 'Accept',
      strengths: 'Well-motivated compression-robustness tradeoff with clean convergence proof.',
      weaknesses: 'Non-IID client partitioning could be stressed further on CIFAR-100.',
      detailedComments: 'Draft notes in progress — verifying theorem 2 constants before final submission.',
      suggestionsForImprovement: 'Add runtime overhead table on Raspberry Pi edge clients.',
      status: 'draft',
    },
    {
      assignment: assignments[1]._id,
      submission: subICAI001._id,
      conference: confICAI._id,
      reviewer: revHannah._id,
      scores: {
        originality: 4,
        technicalQuality: 5,
        relevance: 4,
        clarity: 4,
        presentationQuality: 4,
      },
      overallScore: 4.2,
      recommendation: 'Accept',
      strengths: 'Clear algorithmic formulation and strong empirical resilience at 30% adversarial nodes.',
      weaknesses: 'Hyperparameter sensitivity to sparsification threshold k is only briefly discussed.',
      detailedComments: 'Solid contribution to federated optimization. The communication vs accuracy Pareto curve in Fig. 3 is convincing.',
      suggestionsForImprovement: 'Include sensitivity sweep for k in {0.05, 0.1, 0.2} in the camera-ready appendix.',
      confidentialRemarksToChair: 'Strong contender for acceptance once rebuttal addresses threshold tuning.',
      status: 'submitted',
      submittedAt: daysFromNow(-4),
    },
    {
      assignment: assignments[2]._id,
      submission: subICAI002._id,
      conference: confICAI._id,
      reviewer: demoReviewer._id,
      scores: {
        originality: 5,
        technicalQuality: 5,
        relevance: 5,
        clarity: 4,
        presentationQuality: 4,
      },
      overallScore: 4.6,
      recommendation: 'Strong Accept',
      strengths: 'Novel integration of neural graph policies with SMT safety certificates.',
      weaknesses: 'Verifier latency scales quadratically beyond 24 agents.',
      detailedComments: 'A standout paper bridging neuro-symbolic AI and formal safety.',
      suggestionsForImprovement: 'Discuss hierarchical decomposition for large swarms.',
      status: 'submitted',
      submittedAt: daysFromNow(-6),
    },
    {
      assignment: assignments[3]._id,
      submission: subICAI002._id,
      conference: confICAI._id,
      reviewer: revKenji._id,
      scores: {
        originality: 5,
        technicalQuality: 4,
        relevance: 5,
        clarity: 5,
        presentationQuality: 4,
      },
      overallScore: 4.6,
      recommendation: 'Strong Accept',
      strengths: 'Crystal-clear formalization and reproducible benchmark suite.',
      weaknesses: 'Minor notation typos in Section 4.1.',
      detailedComments: 'Highly relevant to ICAI AI Safety track. Strongly recommend acceptance.',
      suggestionsForImprovement: 'Fix notation consistency between Definition 1 and Algorithm 2.',
      status: 'submitted',
      submittedAt: daysFromNow(-5),
    },
    {
      assignment: assignments[5]._id,
      submission: subICAI003._id,
      conference: confICAI._id,
      reviewer: revKenji._id,
      scores: {
        originality: 4,
        technicalQuality: 4,
        relevance: 5,
        clarity: 4,
        presentationQuality: 4,
      },
      overallScore: 4.2,
      recommendation: 'Weak Accept',
      strengths: 'Practical decoding-time verification for biomedical RAG.',
      weaknesses: 'Latency overhead of entailment checks during beam search is underreported.',
      detailedComments: 'Helpful contribution for clinical NLP safety; awaiting second review.',
      suggestionsForImprovement: 'Report tokens/sec throughput with and without verifier.',
      status: 'submitted',
      submittedAt: daysFromNow(-3),
    },
    {
      assignment: assignments[6]._id,
      submission: subICSE001._id,
      conference: confICSE._id,
      reviewer: revLucas._id,
      scores: {
        originality: 4,
        technicalQuality: 4,
        relevance: 5,
        clarity: 4,
        presentationQuality: 3,
      },
      overallScore: 4.0,
      recommendation: 'Weak Accept',
      strengths: 'Low-latency causal trace localization demonstrated on realistic microservice workloads.',
      weaknesses: 'Missing head-to-head comparison against GNN-based root-cause tools.',
      detailedComments: 'Good engineering paper. Needs an expanded baseline comparison for camera-ready.',
      suggestionsForImprovement: 'Compare against TraceDiag and MicroRCA.',
      status: 'submitted',
      submittedAt: daysFromNow(-8),
    },
    {
      assignment: assignments[7]._id,
      submission: subICSE001._id,
      conference: confICSE._id,
      reviewer: demoReviewer._id,
      scores: {
        originality: 4,
        technicalQuality: 4,
        relevance: 4,
        clarity: 4,
        presentationQuality: 3,
      },
      overallScore: 3.8,
      recommendation: 'Weak Accept',
      strengths: 'Well-engineered evaluation harness and clean problem framing.',
      weaknesses: 'Figures 2 and 4 need higher-contrast labels.',
      detailedComments: 'Recommend Accept with Minor Revision.',
      suggestionsForImprovement: 'Improve figure legibility and add baseline comparison.',
      status: 'submitted',
      submittedAt: daysFromNow(-7),
    },
    {
      assignment: assignments[9]._id,
      submission: subICSE003._id,
      conference: confICSE._id,
      reviewer: revLucas._id,
      scores: {
        originality: 2,
        technicalQuality: 2,
        relevance: 3,
        clarity: 2,
        presentationQuality: 2,
      },
      overallScore: 2.2,
      recommendation: 'Reject',
      strengths: 'Interesting industrial motivation on legacy Cobol maintenance.',
      weaknesses: 'Evaluation only covers one small proprietary module without statistical significance.',
      detailedComments: 'Not ready for publication at ICSE-Symp in its current form.',
      suggestionsForImprovement: 'Evaluate on multiple open-source COBOL testbeds and formalize slicing rules.',
      status: 'submitted',
      submittedAt: daysFromNow(-10),
    },
  ]);

  // 6. Conflict of Interest (so Chair sees COI blocking live on CPS-2027-ICAI-004 for Elena Vance!)
  await ConflictOfInterest.insertMany([
    {
      submission: subICAI004._id,
      conference: confICAI._id,
      reviewer: demoReviewer._id,
      declaredBy: demoReviewer._id,
      conflictType: 'coauthor',
      reason: 'Co-author on this submission (Prof. Elena Vance, ETH Zurich).',
      status: 'active',
      declaredAt: daysFromNow(-5),
    },
    {
      submission: subICDS001._id,
      conference: confICDS._id,
      reviewer: revHannah._id,
      declaredBy: demoChair._id,
      conflictType: 'institutional',
      reason: 'Recent joint grant collaboration with co-author institution.',
      status: 'active',
      declaredAt: daysFromNow(-2),
    },
  ]);

  // 7. Confidential Discussion Messages
  await DiscussionMessage.insertMany([
    {
      submission: subICAI001._id,
      sender: demoChair._id,
      senderRole: 'chair',
      visibility: 'pc_confidential',
      message: 'Initiating PC discussion for CPS-2027-ICAI-001. Dr. Brooks has submitted her review (4.2/5). Prof. Vance, please share your thoughts once your draft is finalized.',
      isInitiatedByChair: true,
      createdAt: daysFromNow(-3),
    },
    {
      submission: subICAI001._id,
      sender: revHannah._id,
      senderRole: 'reviewer',
      visibility: 'pc_confidential',
      message: 'The authors uploaded a concise rebuttal explaining the sparsification sensitivity sweep. My positive assessment stands.',
      isInitiatedByChair: false,
      createdAt: daysFromNow(-1),
    },
  ]);

  // 8. Author Rebuttal
  await Rebuttal.insertMany([
    {
      submission: subICAI001._id,
      author: demoAuthor._id,
      addressedPoints: 'Reviewer #1 sensitivity to sparsification threshold k',
      content:
        'We thank the reviewers for their constructive feedback. In response to the question on sparsification threshold k, we ran an ablation across k ∈ {0.05, 0.10, 0.20, 0.50} on Non-IID CIFAR-100. Across k ∈ [0.10, 0.20], FedAGC maintains within 0.7% of uncompressed accuracy while cutting uplink bandwidth by 3.4x. We will include the full table and Raspberry Pi edge latency benchmarks in the camera-ready appendix.',
      submittedAt: daysFromNow(-2),
    },
  ]);

  // 9. Notifications (with Email Delivery status aligned to Level 0 DFD)
  await Notification.insertMany([
    {
      recipient: demoAuthor._id,
      conference: confICAI._id,
      submission: subICAI002._id,
      title: 'Final Decision Published: CPS-2027-ICAI-002',
      message: 'Congratulations! Your paper "Neuro-Symbolic Verification for Safety-Critical Multi-Agent Planning" has been ACCEPTED to ICAI 2027.',
      type: 'decision',
      isRead: false,
      emailDelivery: { sent: true, status: 'delivered', recipientEmail: demoAuthor.email, loggedAt: daysFromNow(-2) },
    },
    {
      recipient: demoAuthor._id,
      conference: confICSE._id,
      submission: subICSE001._id,
      title: 'Decision Notice: CPS-2027-ICSE-001',
      message: 'Your paper "Automated Root-Cause Localization in Microservice Traces" was Accepted with Revision. Please review chair remarks.',
      type: 'decision',
      isRead: false,
      emailDelivery: { sent: true, status: 'delivered', recipientEmail: demoAuthor.email, loggedAt: daysFromNow(-1) },
    },
    {
      recipient: demoReviewer._id,
      conference: confICAI._id,
      submission: subICAI003._id,
      title: 'New Review Invitation: CPS-2027-ICAI-003',
      message: 'You have been invited to review "Hallucination Mitigation in Retrieval-Augmented Biomedical Language Models" for ICAI 2027.',
      type: 'assignment',
      isRead: false,
      emailDelivery: { sent: true, status: 'delivered', recipientEmail: demoReviewer.email, loggedAt: daysFromNow(-2) },
    },
    {
      recipient: demoChair._id,
      conference: confICAI._id,
      submission: subICAI001._id,
      title: 'Author Rebuttal Submitted: CPS-2027-ICAI-001',
      message: 'Authors submitted a rebuttal response for "Byzantine-Resilient Federated Learning with Adaptive Gradient Compression".',
      type: 'rebuttal',
      isRead: false,
      emailDelivery: { sent: true, status: 'delivered', recipientEmail: demoChair.email, loggedAt: daysFromNow(-2) },
    },
  ]);

  // 10. Audit Logs
  await AuditLog.insertMany([
    {
      activity: 'CONFERENCE_CREATED',
      actor: demoOrganizer._id,
      actorName: demoOrganizer.name,
      actorRole: 'organizer',
      conference: confICAI._id,
      targetLabel: 'ICAI 2027',
      description: 'Published Call for Papers and submission tracks for International Conference on Artificial Intelligence (ICAI 2027).',
      createdAt: daysFromNow(-30),
    },
    {
      activity: 'PAPER_SUBMITTED',
      actor: demoAuthor._id,
      actorName: demoAuthor.name,
      actorRole: 'author',
      conference: confICAI._id,
      submission: subICAI001._id,
      targetLabel: 'CPS-2027-ICAI-001',
      description: 'Submitted paper "Byzantine-Resilient Federated Learning with Adaptive Gradient Compression" to Machine Learning track.',
      createdAt: daysFromNow(-12),
    },
    {
      activity: 'REVIEWER_ASSIGNED',
      actor: demoChair._id,
      actorName: demoChair.name,
      actorRole: 'chair',
      conference: confICAI._id,
      submission: subICAI001._id,
      targetLabel: 'CPS-2027-ICAI-001',
      description: 'Assigned Prof. Elena Vance and Dr. Hannah Brooks to review CPS-2027-ICAI-001.',
      createdAt: daysFromNow(-9),
    },
    {
      activity: 'CONFLICT_DECLARED',
      actor: demoReviewer._id,
      actorName: demoReviewer.name,
      actorRole: 'reviewer',
      conference: confICAI._id,
      submission: subICAI004._id,
      targetLabel: 'CPS-2027-ICAI-004',
      description: 'Declared co-author conflict of interest for CPS-2027-ICAI-004.',
      createdAt: daysFromNow(-5),
    },
    {
      activity: 'REVIEW_SUBMITTED',
      actor: revHannah._id,
      actorName: revHannah.name,
      actorRole: 'reviewer',
      conference: confICAI._id,
      submission: subICAI001._id,
      targetLabel: 'CPS-2027-ICAI-001',
      description: 'Submitted peer review for CPS-2027-ICAI-001 (Score: 4.2/5, Recommendation: Accept).',
      createdAt: daysFromNow(-4),
    },
    {
      activity: 'DECISION_PUBLISHED',
      actor: demoChair._id,
      actorName: demoChair.name,
      actorRole: 'chair',
      conference: confICAI._id,
      submission: subICAI002._id,
      targetLabel: 'CPS-2027-ICAI-002',
      description: 'Published final decision "Accepted" for CPS-2027-ICAI-002 (Avg Score: 4.6/5).',
      createdAt: daysFromNow(-2),
    },
  ]);

  return {
    usersCount: users.length,
    conferencesCount: conferences.length,
    submissionsCount: submissions.length,
  };
};

const seedIfEmpty = async () => {
  const existingUsers = await User.countDocuments();
  if (existingUsers === 0) {
    console.log('[Seed] Empty database detected. Seeding realistic academic conference data...');
    const result = await seedDatabaseData({ reset: false });
    console.log(
      `[Seed] Seeded ${result.usersCount} users, ${result.conferencesCount} conferences, ${result.submissionsCount} submissions.`
    );
  }
};

module.exports = {
  seedDatabaseData,
  seedIfEmpty,
};
