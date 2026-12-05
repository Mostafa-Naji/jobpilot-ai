export type ViewKey = "dashboard" | "jobs" | "cv" | "applications" | "interview" | "email";

export type Job = {
  id: string;
  title: string;
  company: string;
  logo: string;
  logoColor: string;
  location: string;
  mode: string;
  salary: string;
  posted: string;
  match: number;
  quality: number;
  skills: string[];
  description: string;
  reasons: { title: string; detail: string }[];
  gaps: string[];
  url?: string;
  source?: string;
  isNew?: boolean;
};

export type CvRecord = {
  id: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  status: string;
  skills: string[];
  experienceSummary: string;
  shareWithAdmin: boolean;
  isActive: boolean;
  createdAt: string;
  ownerEmail?: string;
};

export type EmailSettings = {
  emailAddress: string;
  provider: "gmail" | "outlook" | "";
  status: "not_configured" | "saved" | "connected";
};

export type EmailMessage = {
  id: string;
  subject: string;
  sender: string;
  snippet: string;
  receivedAt: string;
  isRead: boolean;
};

export type Suggestion = {
  id: string;
  title: string;
  summary: string;
  reason: string;
  impact: number;
  scope: string;
};

export type ApplicationRecord = {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  status: string;
  matchScore: number;
  reviewScore: number;
  appliedAt: string;
  source: string;
};

export type QueueItem = {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  source: string;
  matchScore: number;
  coverLetter: string;
  screeningAnswers: { question: string; answer: string }[];
  status: "prepared" | "approved" | "opened" | "submitted" | "skipped";
  preparedAt: string;
};

export const jobs: Job[] = [
  {
    id: "job-fullstack-novus",
    title: "Full Stack Developer",
    company: "Novus Labs",
    logo: "N",
    logoColor: "#1a5b46",
    location: "Remote · MENA",
    mode: "Remote",
    salary: "$1,400–$2,100",
    posted: "منذ ساعتين",
    match: 92,
    quality: 94,
    skills: ["TypeScript", "React", "Node.js", "MongoDB", "REST APIs"],
    description:
      "تطوير ميزات ويب كاملة من الواجهة إلى الخادم، والمساهمة في تصميم الـAPIs وتحسين تجربة المستخدم ضمن فريق منتج صغير سريع الحركة.",
    reasons: [
      { title: "تطابق تقني قوي", detail: "مشاريع فعلية في React وNode.js وMongoDB وTypeScript." },
      { title: "خبرة تنفيذ كاملة", detail: "بناء مواقع عملاء وتطبيقات Full Stack من البداية للنهاية." },
    ],
    gaps: ["الوظيفة تفضّل خبرة اختبارات آلية؛ لا توجد خبرة موثقة بها في الملف الحالي."],
  },
  {
    id: "job-frontend-orbit",
    title: "Frontend Developer",
    company: "Orbit Commerce",
    logo: "O",
    logoColor: "#4d61c8",
    location: "Beirut · Hybrid",
    mode: "Hybrid",
    salary: "$1,200–$1,800",
    posted: "منذ 5 ساعات",
    match: 87,
    quality: 91,
    skills: ["React", "Next.js", "CSS", "UI/UX", "Git"],
    description:
      "بناء واجهات تجارة إلكترونية سريعة ومتجاوبة، وتحويل التصاميم إلى مكونات قابلة لإعادة الاستخدام بالتعاون مع فريق التصميم.",
    reasons: [
      { title: "واجهة وتجربة مستخدم", detail: "خبرة HTML/CSS/JavaScript وشهادة UI/UX موثقة." },
      { title: "مشاريع حديثة", detail: "استخدام فعلي لـNext.js وReact في مشاريع تعليمية وتجارية." },
    ],
    gaps: ["لا توجد خبرة موثقة في أدوات الاختبار البصري المطلوبة كميزة إضافية."],
  },
  {
    id: "job-junior-stack-lumen",
    title: "Junior Web Developer",
    company: "Lumen Digital",
    logo: "L",
    logoColor: "#c7742f",
    location: "Remote · Lebanon",
    mode: "Remote",
    salary: "$900–$1,300",
    posted: "أمس",
    match: 81,
    quality: 88,
    skills: ["HTML", "CSS", "JavaScript", "PHP", "MySQL"],
    description:
      "صيانة وتطوير مواقع العملاء، معالجة طلبات الدعم، وبناء صفحات ومزايا جديدة باستخدام JavaScript وPHP.",
    reasons: [
      { title: "تطابق مباشر", detail: "خبرة موثقة في HTML وCSS وJavaScript وPHP." },
      { title: "تعامل مع العملاء", detail: "خبرة عمل حر وتسليم مواقع لعملاء فعليين." },
    ],
    gaps: ["الراتب أقل من الفرص الأعلى تطابقاً، لذلك صُنفت كخيار احتياطي."],
  },
];

export const suggestions: Suggestion[] = [
  {
    id: "suggest-project-impact",
    title: "إبراز أثر مشاريع الـFull Stack",
    summary: "اقتراح إضافة نتيجة ملموسة بجانب مشروع Job Portal أو QueueBuddy.",
    reason:
      "الوصف الحالي يذكر التقنيات، لكن مسؤولي التوظيف يبحثون أيضاً عن المشكلة التي حُلّت وما الذي نفذته أنت تحديداً. لن نخترع أرقاماً غير موثقة.",
    impact: 6,
    scope: "قسم المشاريع",
  },
  {
    id: "suggest-tech-order",
    title: "ترتيب المهارات حسب الوظيفة",
    summary: "اقتراح وضع React وTypeScript وNode.js قبل المهارات الأقل صلة لهذه الفرصة.",
    reason:
      "ترتيب المهارات المطابقة في البداية يحسن سرعة القراءة البشرية والالتقاط الآلي، من دون إضافة أي مهارة جديدة.",
    impact: 3,
    scope: "قسم المهارات",
  },
  {
    id: "suggest-summary-focus",
    title: "تركيز الملخص المهني",
    summary: "اقتراح جعل الملخص يركز على تطوير الويب والمشاريع التي أنجزتها فعلياً.",
    reason:
      "الملخص المركز يساعد على فهم توجهك خلال ثوانٍ. تبقى خبرات التصوير والتعليم محفوظة كما هي في أقسامها.",
    impact: 4,
    scope: "الملخص المهني",
  },
];

export const verifiedFacts = [
  "بكالوريوس علوم الحاسوب من الجامعة اللبنانية الدولية (2024)",
  "خبرة تطوير مواقع باستخدام HTML وCSS وJavaScript وPHP",
  "مشاريع فعلية باستخدام React وNext.js وNode.js وMongoDB وTypeScript",
  "عمل حر مع عملاء وبناء حلول ويب من البداية إلى التسليم",
  "شهادة UI/UX وشهادات Cisco في الشبكات والدعم التقني",
];

export const interviewQuestions = [
  {
    id: "general-intro",
    type: "عام",
    question: "Tell me about yourself.",
    answer:
      "I am a Computer Science graduate with practical experience building websites and full-stack projects. I have worked with HTML, CSS, JavaScript, PHP, React, Node.js, MongoDB, and TypeScript. As a freelancer, I learned how to understand client needs and deliver complete solutions. I am now looking for a role where I can grow as a developer and contribute to a real product team.",
  },
  {
    id: "general-role",
    type: "عام",
    question: "Why are you interested in this role?",
    answer:
      "This role matches the kind of work I have been building toward. I have practical experience across both frontend and backend development, and I want to use those skills in a collaborative product team. I am especially interested in improving my engineering practices while contributing from the experience I already have with web projects.",
  },
  {
    id: "technical-api",
    type: "تقني",
    question: "How would you design authentication for a REST API?",
    answer:
      "In my Job Portal project, I implemented signup and login using bcrypt for password hashing and JWT for authentication. Protected routes checked a Bearer token in middleware before allowing actions such as creating a job. In production, I would also validate inputs, use short-lived tokens, keep secrets outside the code, add rate limiting, and centralize authorization checks.",
  },
  {
    id: "technical-state",
    type: "تقني",
    question: "How do you keep UI data synchronized with the backend?",
    answer:
      "In my QueueBuddy project, the frontend requested seat data from the backend and used polling to refresh availability. I kept seat status in the database and treated the server as the source of truth. For a larger system, I would also handle loading and error states, prevent conflicting reservations on the server, and consider real-time updates when the product requires them.",
  },
];
