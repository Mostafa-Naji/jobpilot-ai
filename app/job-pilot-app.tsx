"use client";

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  interviewQuestions,
  jobs,
  suggestions,
  type ApplicationRecord,
  type CvRecord,
  type EmailMessage,
  type EmailSettings,
  type Job,
  type QueueItem,
  type ViewKey,
} from "../lib/domain";

type Decision = "accepted" | "rejected";
type IconName =
  | "grid" | "briefcase" | "document" | "send" | "message" | "shield"
  | "search" | "bell" | "target" | "spark" | "trend" | "check"
  | "location" | "clock" | "wallet" | "arrow" | "lock" | "chevron"
  | "close" | "warning" | "chart" | "refresh" | "upload" | "inbox" | "eye";

const viewCopy: Record<ViewKey, { title: string; subtitle: string }> = {
  dashboard: { title: "لوحة القيادة", subtitle: "نظرة سريعة على أفضل خطواتك التالية" },
  jobs: { title: "الفرص الذكية", subtitle: "فرص مرتبة حسب التطابق والجودة" },
  cv: { title: "مركز الـCV", subtitle: "اقتراحات فقط—والنسخة الأصلية تبقى محمية" },
  applications: { title: "طلبات التقديم", subtitle: "كل طلب وتفاصيله في مكان واحد" },
  interview: { title: "التحضير للمقابلة", subtitle: "أسئلة وإجابات مبنية على خبرتك الفعلية" },
  email: { title: "البريد والردود", subtitle: "بريد التقديم وردود الشركات في مكان واحد" },
};

const navItems: { key: ViewKey; label: string; icon: IconName }[] = [
  { key: "dashboard", label: "لوحة القيادة", icon: "grid" },
  { key: "jobs", label: "الفرص الذكية", icon: "briefcase" },
  { key: "cv", label: "مركز الـCV", icon: "document" },
  { key: "applications", label: "طلبات التقديم", icon: "send" },
  { key: "interview", label: "المقابلات", icon: "message" },
  { key: "email", label: "البريد والردود", icon: "inbox" },
];

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/></>,
    document: <><path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5M9 12h6M9 16h6"/></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8M8 13h5"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-5"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
    spark: <><path d="m12 3 1.4 4.2L18 9l-4.6 1.8L12 15l-1.4-4.2L6 9l4.6-1.8Z"/><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7Z"/></>,
    trend: <><path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    location: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    wallet: <><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 10h5v5h-5a2.5 2.5 0 0 1 0-5Z"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    chevron: <path d="m6 9 6 6 6-6"/>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    warning: <><path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
    refresh: <><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M6.1 9a7 7 0 0 1 11.6-2.6L20 12M4 12l2.3 5.6A7 7 0 0 0 17.9 15"/></>,
    upload: <><path d="M12 16V3M7 8l5-5 5 5"/><path d="M4 15v5h16v-5"/></>,
    inbox: <><path d="M4 4h16l2 11v5H2v-5Z"/><path d="M2 15h6l2 3h4l2-3h6"/></>,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function JobLogo({ job }: { job: Job }) {
  return <div className="company-logo" style={{ "--logo-color": job.logoColor } as CSSProperties}>{job.logo}</div>;
}

export default function JobPilotApp() {
  const [view, setView] = useState<ViewKey>("dashboard");
  const [selectedJobId, setSelectedJobId] = useState(jobs[0].id);
  const [reviewJob, setReviewJob] = useState<Job | null>(null);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [queueConsentText, setQueueConsentText] = useState("");
  const [queueBusy, setQueueBusy] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [openQuestion, setOpenQuestion] = useState(interviewQuestions[0].id);
  const [mockAnswer, setMockAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<{ score: number; message: string } | null>(null);
  const [search, setSearch] = useState("");
  const [jobPool, setJobPool] = useState<Job[]>(jobs);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [refreshingJobs, setRefreshingJobs] = useState(false);
  const [activeCvName, setActiveCvName] = useState<string | null>(null);
  const [cvs, setCvs] = useState<CvRecord[]>([]);
  const [adminCvs, setAdminCvs] = useState<CvRecord[]>([]);
  const [adminPrivateCount, setAdminPrivateCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [emailSettings, setEmailSettings] = useState<EmailSettings>({ emailAddress: "", provider: "", status: "not_configured" });
  const [emailMessages, setEmailMessages] = useState<EmailMessage[]>([]);
  const [syncingEmail, setSyncingEmail] = useState(false);

  const selectedJob = jobPool.find((job) => job.id === selectedJobId) ?? jobPool[0] ?? jobs[0];
  const currentApplication = applications[0];
  const acceptedCount = Object.values(decisions).filter((value) => value === "accepted").length;
  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return jobPool;
    return jobPool.filter((job) => `${job.title} ${job.company} ${job.skills.join(" ")}`.toLowerCase().includes(query));
  }, [search, jobPool]);

  useEffect(() => {
    const load = async () => {
      const requests = await Promise.allSettled([
        fetch("/api/applications").then((response) => response.ok ? response.json() : Promise.reject()),
        fetch("/api/suggestions").then((response) => response.ok ? response.json() : Promise.reject()),
        fetch("/api/cvs").then((response) => response.ok ? response.json() : Promise.reject()),
        fetch("/api/jobs").then((response) => response.ok ? response.json() : Promise.reject()),
        fetch("/api/session").then((response) => response.ok ? response.json() : Promise.reject()),
        fetch("/api/email/settings").then((response) => response.ok ? response.json() : Promise.reject()),
        fetch("/api/email/messages").then((response) => response.ok ? response.json() : Promise.reject()),
        fetch("/api/application-queue").then((response) => response.ok ? response.json() : Promise.reject()),
      ]);
      if (requests[0].status === "fulfilled") setApplications(requests[0].value.applications ?? []);
      if (requests[1].status === "fulfilled") setDecisions(requests[1].value.decisions ?? {});
      if (requests[2].status === "fulfilled") setCvs(requests[2].value.cvs ?? []);
      if (requests[3].status === "fulfilled" && requests[3].value.jobs?.length) {
        setJobPool(requests[3].value.jobs);
        setLastUpdated(requests[3].value.lastUpdated ?? null);
        setActiveCvName(requests[3].value.activeCv ?? null);
        setSelectedJobId(requests[3].value.jobs[0].id);
      }
      if (requests[4].status === "fulfilled") {
        const sessionData = requests[4].value;
        setIsAdmin(Boolean(sessionData.isAdmin));
        if (sessionData.email) {
          setEmailSettings((current) => current.emailAddress ? current : { ...current, emailAddress: sessionData.email });
        }
        if (sessionData.isAdmin) {
          fetch("/api/admin/cvs").then((response) => response.ok ? response.json() : Promise.reject()).then((data) => {
            setAdminCvs(data.cvs ?? []);
            setAdminPrivateCount(data.privateCount ?? 0);
          }).catch(() => undefined);
        }
      }
      if (requests[5].status === "fulfilled") setEmailSettings(requests[5].value.settings);
      if (requests[6].status === "fulfilled") setEmailMessages(requests[6].value.messages ?? []);
      if (requests[7].status === "fulfilled") {
        setQueueItems(requests[7].value.items ?? []);
        setQueueConsentText(requests[7].value.consentText ?? "");
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "email") setView("email");
      if (params.get("connected") === "1") setToast({ message: "تم ربط صندوق البريد بنجاح." });
      if (params.get("email_error")) setToast({ message: params.get("email_error") ?? "فشل ربط البريد.", error: true });
    };
    void load();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function navigate(nextView: ViewKey) {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function beginReview(job: Job) {
    setSelectedJobId(job.id);
    setConsent(false);
    setReviewJob(job);
  }

  async function saveDecision(suggestionId: string, decision: Decision) {
    const previous = decisions[suggestionId];
    setDecisions((current) => ({ ...current, [suggestionId]: decision }));
    try {
      const response = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ suggestionId, decision }),
      });
      if (!response.ok) throw new Error("save failed");
      setToast({ message: decision === "accepted" ? "تم اعتماد الاقتراح فقط. بقي الـCV الأصلي دون تعديل." : "تم رفض الاقتراح، ولن يُستخدم في أي نسخة." });
    } catch {
      setDecisions((current) => {
        const next = { ...current };
        if (previous) next[suggestionId] = previous;
        else delete next[suggestionId];
        return next;
      });
      setToast({ message: "لم نتمكن من حفظ قرارك. لم يتغير أي شيء في الـCV.", error: true });
    }
  }

  async function refreshJobs() {
    setRefreshingJobs(true);
    try {
      const response = await fetch("/api/jobs", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "refresh failed");
      setJobPool(data.jobs ?? []);
      setLastUpdated(data.lastUpdated ?? new Date().toISOString());
      setActiveCvName(data.activeCv ?? null);
      if (data.jobs?.[0]) setSelectedJobId(data.jobs[0].id);
      setToast({ message: `تم تحديث ${data.count ?? data.jobs?.length ?? 0} فرصة من ${data.sources ?? 0} مصادر.` });
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "تعذّر تحديث الوظائف الآن.", error: true });
    } finally {
      setRefreshingJobs(false);
    }
  }

  async function uploadCv(file: File, shareWithAdmin: boolean) {
    setUploadingCv(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("shareWithAdmin", String(shareWithAdmin));
      const response = await fetch("/api/cvs", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "upload failed");
      setCvs((current) => [data.cv, ...current]);
      if (data.cv.isActive) setActiveCvName(data.cv.fileName);
      setToast({ message: `تم تحليل ${data.cv.fileName}. وجدنا ${data.cv.skills.length} مهارات وربطناها بالوظائف المناسبة.` });
      await refreshJobs();
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "تعذّر تحليل الـCV.", error: true });
    } finally {
      setUploadingCv(false);
    }
  }

  async function updateCv(id: string, changes: { shareWithAdmin?: boolean; makeActive?: boolean }) {
    try {
      const response = await fetch("/api/cvs", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...changes }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "update failed");
      setCvs((current) => current.map((cv) => changes.makeActive ? { ...cv, isActive: cv.id === id } : cv.id === id ? data.cv : cv));
      if (changes.makeActive) {
        setActiveCvName(data.cv.fileName);
        await refreshJobs();
      }
      setToast({ message: changes.makeActive ? "تم اعتماد هذا الـCV للمطابقة." : data.cv.shareWithAdmin ? "تم منح المشرف إذن عرض الملخّص." : "تم إلغاء إذن الأدمن فوراً." });
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "تعذّر تحديث الملف.", error: true });
    }
  }

  async function saveEmailSettings(next: EmailSettings) {
    try {
      const response = await fetch("/api/email/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(next) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "save failed");
      setEmailSettings(data.settings);
      setToast({ message: "تم حفظ بريد التقديم. سيُستخدم في الطلبات الجديدة." });
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "تعذّر حفظ البريد.", error: true });
    }
  }

  async function connectEmail(provider: "gmail" | "outlook") {
    try {
      const response = await fetch("/api/email/connect", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "connection failed");
      window.location.assign(data.url);
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "تعذّر بدء ربط البريد.", error: true });
    }
  }

  async function syncEmail() {
    setSyncingEmail(true);
    try {
      const response = await fetch("/api/email/messages", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "sync failed");
      setEmailMessages(data.messages ?? []);
      setToast({ message: `تمت مزامنة ${data.synced ?? 0} رسالة مرتبطة بالتوظيف.` });
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "تعذّرت مزامنة البريد.", error: true });
    } finally {
      setSyncingEmail(false);
    }
  }

  async function submitApplication() {
    if (!reviewJob || !consent) return;
    setSubmitting(true);
    if (reviewJob.url) window.open(reviewJob.url, "_blank", "noopener,noreferrer");
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jobId: reviewJob.id,
          jobTitle: reviewJob.title,
          company: reviewJob.company,
          matchScore: reviewJob.match,
          reviewScore: reviewJob.quality,
          source: "JobPilot reviewed application",
          approvedSuggestionIds: Object.entries(decisions).filter(([, value]) => value === "accepted").map(([key]) => key),
          contactEmail: emailSettings.emailAddress,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "submission failed");
      setApplications((current) => [data.application, ...current.filter((item) => item.jobId !== data.application.jobId)]);
      setReviewJob(null);
      setConsent(false);
      setToast({ message: reviewJob.url ? "تم فتح صفحة التقديم وحفظها كقيد المتابعة. أكّد الإرسال فقط بعد إتمامه في موقع الشركة." : "تم حفظ الطلب قيد المتابعة." });
      navigate("interview");
    } catch {
      setToast({ message: "لم يتم إرسال أو حفظ الطلب. راجع الاتصال وحاول مجدداً.", error: true });
    } finally {
      setSubmitting(false);
    }
  }

  async function queueAction(action: string, extras: Record<string, unknown> = {}) {
    setQueueBusy(true);
    try {
      const response = await fetch("/api/application-queue", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, ...extras }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "تعذّر تحديث مركز التقديم.");
      setQueueItems(data.items ?? []);
      setToast({ message: action === "prepare" ? "تم تجهيز أفضل 5 فرص ومسوداتها من الـCV." : action === "approve" ? "تم تسجيل موافقتك على الدفعة. افتح كل رابط وأكمل الطلب بنفسك." : "تم تحديث حالة الطلب." });
    } catch (error) { setToast({ message: error instanceof Error ? error.message : "تعذّر تحديث مركز التقديم.", error: true }); }
    finally { setQueueBusy(false); }
  }

  function evaluateAnswer() {
    const words = mockAnswer.trim().split(/\s+/).filter(Boolean);
    if (words.length < 8) {
      setEvaluation({ score: 36, message: "الإجابة قصيرة جداً. أضف موقفاً حقيقياً، ما الذي فعلته، والنتيجة أو ما تعلمته." });
      return;
    }
    const lower = mockAnswer.toLowerCase();
    const evidenceTerms = ["project", "built", "implemented", "client", "react", "node", "php", "javascript", "مشروع", "نفذت", "عميل"];
    const evidence = evidenceTerms.filter((term) => lower.includes(term)).length;
    const score = Math.min(92, 52 + Math.min(words.length, 45) / 2 + evidence * 4);
    setEvaluation({
      score: Math.round(score),
      message: evidence >= 2
        ? "إجابة جيدة ومتصلة بخبرة حقيقية. حسّنها بإضافة نتيجة واضحة واختصر المقدمة إلى جملة واحدة."
        : "البنية واضحة، لكن اربطها بمشروع حقيقي من خبرتك واذكر دورك تحديداً. تجنب أي رقم أو إنجاز غير موثق.",
    });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Icon name="arrow" /></div>
          <div className="brand-name">JobPilot <span>AI</span></div>
        </div>
        <div className="nav-label">مساحة العمل</div>
        <nav className="nav-list" aria-label="التنقل الرئيسي">
          {navItems.map((item) => (
            <button key={item.key} className={`nav-item ${view === item.key ? "active" : ""}`} onClick={() => navigate(item.key)}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="safety-card">
          <div className="safety-icon"><Icon name="shield" /></div>
          <strong>وضع الموافقة الصريحة مفعّل</strong>
          <p>لا تعديل للـCV ولا حفظ لطلب تقديم قبل مراجعتك وموافقتك.</p>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="page-title">
            <h1>{viewCopy[view].title}</h1>
            <p>{viewCopy[view].subtitle}</p>
          </div>
          <div className="top-actions">
            <label className="search-box">
              <Icon name="search" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} onFocus={() => setView("jobs")} aria-label="البحث في الوظائف" placeholder="ابحث عن وظيفة أو مهارة..." />
            </label>
            <button className="icon-button" aria-label="الإشعارات"><Icon name="bell" /><span className="notification-dot" /></button>
            <div className="avatar" aria-label="مساحة العمل">JP</div>
          </div>
        </header>

        <main className="content">
          <div className="status-strip">
            <div><Icon name="shield" /><span><strong>الـCV الأصلي محمي.</strong> كل تحسين يحتاج قراراً منفصلاً منك.</span></div>
            <span className="status-pill">{lastUpdated ? "مصادر خارجية" : "وظائف تجريبية"}</span>
          </div>

          {view === "dashboard" && <Dashboard applications={applications} acceptedCount={acceptedCount} availableJobs={jobPool} cvCount={cvs.length} onNavigate={navigate} onReview={beginReview} />}
          {view === "jobs" && <JobsView visibleJobs={filteredJobs} selectedJob={selectedJob} onSelect={setSelectedJobId} onReview={beginReview} onRefresh={refreshJobs} refreshing={refreshingJobs} lastUpdated={lastUpdated} activeCvName={activeCvName} />}
          {view === "cv" && <CvView decisions={decisions} onDecision={saveDecision} cvs={cvs} onUpload={uploadCv} uploading={uploadingCv} onUpdate={updateCv} isAdmin={isAdmin} adminCvs={adminCvs} privateCount={adminPrivateCount} />}
          {view === "applications" && <ApplicationsView applications={applications} queueItems={queueItems} consentText={queueConsentText} busy={queueBusy} onQueueAction={queueAction} onFindJobs={() => navigate("jobs")} onInterview={() => navigate("interview")} />}
          {view === "interview" && <InterviewView application={currentApplication} openQuestion={openQuestion} onToggleQuestion={setOpenQuestion} mockAnswer={mockAnswer} onMockAnswer={setMockAnswer} evaluation={evaluation} onEvaluate={evaluateAnswer} onFindJobs={() => navigate("jobs")} />}
          {view === "email" && <EmailView settings={emailSettings} messages={emailMessages} syncing={syncingEmail} onSave={saveEmailSettings} onConnect={connectEmail} onSync={syncEmail} />}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="التنقل على الهاتف">
        {navItems.map((item) => (
          <button key={item.key} className={view === item.key ? "active" : ""} onClick={() => navigate(item.key)}>
            <Icon name={item.icon} /><span>{item.label.replace("الـ", "")}</span>
          </button>
        ))}
      </nav>

      {reviewJob && <ReviewModal job={reviewJob} consent={consent} onConsent={setConsent} submitting={submitting} onClose={() => setReviewJob(null)} onSubmit={submitApplication} acceptedCount={acceptedCount} />}
      {toast && <div className={`toast ${toast.error ? "error" : ""}`} role="status">{toast.message}</div>}
    </div>
  );
}

function Dashboard({ applications, acceptedCount, availableJobs, cvCount, onNavigate, onReview }: { applications: ApplicationRecord[]; acceptedCount: number; availableJobs: Job[]; cvCount: number; onNavigate: (view: ViewKey) => void; onReview: (job: Job) => void }) {
  const progress = Math.min(100, (applications.length / 5) * 100);
  return <>
    <section className="hero-grid">
      <div className="hero-card">
        <div className="eyebrow"><span />أفضل خطوة تالية</div>
        <h2>راجع أفضل الفرص قبل التقديم</h2>
        <p>رتّبنا الفرص حسب التطابق والجودة. ابدأ بالأعلى، راجع كل تفصيل، ثم قرّر بنفسك.</p>
        <div className="hero-actions">
          <button className="primary-button" onClick={() => onReview(availableJobs[0] ?? jobs[0])}>راجع أفضل فرصة <Icon name="arrow" /></button>
          <button className="ghost-button" onClick={() => onNavigate("jobs")}>عرض جميع الفرص</button>
        </div>
        <div className="hero-meter">
          <div className="hero-meter-top"><span>طلبات محفوظة</span><strong>{applications.length}/5</strong></div>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
        </div>
      </div>
      <div className="quality-card">
        <div className="quality-head"><strong>أعلى تطابق</strong><span>تقديري</span></div>
        <div className="score-ring" style={{ "--score": availableJobs[0]?.match ?? 0 } as CSSProperties}><strong>{availableJobs[0]?.match ?? 0}</strong></div>
        <div className="quality-note">{cvCount ? "راجع المهارات المشتركة والمتطلبات قبل اتخاذ القرار." : "ارفع سيرتك الذاتية لمطابقة مهاراتك مع الوظائف المستوردة."}</div>
      </div>
    </section>

    <section className="metrics-grid" aria-label="ملخص الأداء">
      <Metric icon="target" value={String(availableJobs.length)} label="فرص موصى بها" />
      <Metric icon="spark" value={Math.round(availableJobs.reduce((sum, job) => sum + job.match, 0) / Math.max(1, availableJobs.length)) + "%"} label="متوسط التطابق" tone="blue" />
      <Metric icon="document" value={String(cvCount)} label="ملفات CV محللة" />
      <Metric icon="trend" value={String(acceptedCount)} label="اقتراحات معتمدة" tone="amber" />
    </section>

    <section className="dashboard-grid">
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title"><h2>أفضل الفرص لك</h2><p>ترتيب مبني على التطابق، الجودة، والمخاطر</p></div>
          <button className="text-button" onClick={() => onNavigate("jobs")}>عرض الكل</button>
        </div>
        <div className="recommended-list">
          {availableJobs.slice(0, 5).map((job) => <button className="mini-job" key={job.id} onClick={() => onReview(job)}>
            <JobLogo job={job} />
            <div className="mini-job-copy"><strong dir="ltr">{job.title}</strong><span>{job.company} · {job.location}</span></div>
            <div className="match-badge">{job.match}%</div>
          </button>)}
        </div>
      </div>
      <div className="panel">
        <div className="panel-header"><div className="panel-title"><h3>قبل أي تقديم</h3><p>خطوات لمراجعة طلبك</p></div></div>
        <div className="checklist">
          <CheckItem title="حقائق موثقة فقط" detail="لا نضيف مهارة أو إنجازاً غير موجود في خبرتك." />
          <CheckItem title="مراجعة جودة مفهومة" detail="درجة، تفسير، ونقاط تحتاج انتباهك قبل القرار." />
          <CheckItem title="موافقة صريحة" detail="زر التقديم لا يعمل قبل تأكيدك النهائي." />
        </div>
      </div>
    </section>
  </>;
}

function Metric({ icon, value, label, tone }: { icon: IconName; value: string; label: string; tone?: string }) {
  return <div className="metric-card"><div className={`metric-icon ${tone ?? ""}`}><Icon name={icon} /></div><div className="metric-copy"><strong>{value}</strong><span>{label}</span></div></div>;
}

function CheckItem({ title, detail }: { title: string; detail: string }) {
  return <div className="check-item"><div className="check-dot"><Icon name="check" /></div><div className="check-copy"><strong>{title}</strong><span>{detail}</span></div></div>;
}

function JobsView({ visibleJobs, selectedJob, onSelect, onReview, onRefresh, refreshing, lastUpdated, activeCvName }: { visibleJobs: Job[]; selectedJob: Job; onSelect: (id: string) => void; onReview: (job: Job) => void; onRefresh: () => void; refreshing: boolean; lastUpdated: string | null; activeCvName: string | null }) {
  return <>
    <div className="section-heading">
      <div><h2>فرص تستحق وقتك</h2><p>{activeCvName ? `المطابقة مبنية على ${activeCvName}.` : "ارفع CV لنحسب التطابق بناءً على خبرتك."} {lastUpdated ? `آخر تحديث ${formatDate(lastUpdated)}.` : ""}</p></div>
      <div className="filter-row"><button className="filter-chip active">الأفضل تطابقاً</button><button className="filter-chip">Remote</button><button className="filter-chip">حديثة</button><button className="secondary-button" onClick={onRefresh} disabled={refreshing}><Icon name="refresh" />{refreshing ? "جارٍ التحديث..." : "تحديث الوظائف"}</button></div>
    </div>
    <div className="jobs-layout">
      <div className="jobs-list">
        {visibleJobs.length ? visibleJobs.map((job) => <button key={job.id} className={`job-card ${selectedJob.id === job.id ? "selected" : ""}`} onClick={() => onSelect(job.id)}>
          <div className="job-card-top"><div className="job-title-row"><JobLogo job={job} /><div><h3>{job.title}</h3><div className="company">{job.company} {job.source ? `· ${job.source}` : ""}</div></div></div><div>{job.isNew && <span className="new-badge">جديد</span>}<div className="match-badge">{job.match}%</div></div></div>
          <div className="job-meta"><span><Icon name="location" />{job.location}</span><span><Icon name="clock" />{job.posted}</span></div>
        </button>) : <div className="panel empty-state"><div><div className="empty-illustration"><Icon name="search" /></div><h3>لا توجد نتائج</h3><p>جرّب كلمة أخرى مثل React أو PHP.</p></div></div>}
      </div>
      <JobDetail job={selectedJob} onReview={onReview} />
    </div>
  </>;
}

function JobDetail({ job, onReview }: { job: Job; onReview: (job: Job) => void }) {
  return <article className="detail-panel">
    <div className="detail-title-row">
      <div className="detail-title-group"><JobLogo job={job} /><div><h2>{job.title}</h2><p>{job.company}</p></div></div>
      <div className="large-match"><strong>{job.match}%</strong><span>نسبة التطابق</span></div>
    </div>
    <div className="detail-meta-bar"><span><Icon name="location" />{job.location}</span><span><Icon name="briefcase" />{job.mode}</span><span><Icon name="wallet" />{job.salary}</span><span><Icon name="clock" />{job.posted}</span></div>
    <div className="detail-section"><h3>عن الفرصة</h3><p>{job.description}</p></div>
    <div className="detail-section"><h3>المهارات المطلوبة</h3><div className="skill-tags">{job.skills.map((skill) => <span className="skill-tag" key={skill}>{skill}</span>)}</div></div>
    <div className="detail-section"><h3>لماذا تناسبك؟</h3><div className="match-reasons">{job.reasons.map((reason) => <div className="reason-box" key={reason.title}><strong>{reason.title}</strong><span>{reason.detail}</span></div>)}</div></div>
    <div className="detail-section"><h3>نقطة تحتاج انتباهك</h3><ul>{job.gaps.map((gap) => <li key={gap}>{gap}</li>)}</ul></div>
    <div className="detail-footer"><small>لن يتم التقديم الآن. ستراجع الجودة أولاً، ثم يفتح JobPilot رابط المصدر الأصلي. {job.source ? `المصدر: ${job.source}.` : ""}</small><button className="primary-button" onClick={() => onReview(job)}>ابدأ المراجعة <Icon name="arrow" /></button></div>
  </article>;
}

function CvView({ decisions, onDecision, cvs, onUpload, uploading, onUpdate, isAdmin, adminCvs, privateCount }: { decisions: Record<string, Decision>; onDecision: (id: string, decision: Decision) => void; cvs: CvRecord[]; onUpload: (file: File, share: boolean) => void; uploading: boolean; onUpdate: (id: string, changes: { shareWithAdmin?: boolean; makeActive?: boolean }) => void; isAdmin: boolean; adminCvs: CvRecord[]; privateCount: number }) {
  const [file, setFile] = useState<File | null>(null);
  const [share, setShare] = useState(false);
  return <>
    <div className="section-heading"><div><h2>ارفع الـCV ودع JobPilot يفهم خبرتك</h2><p>نستخرج النص والمهارات ونطابق الوظائف معها. نحفظ ملخّص التحليل محلياً دون الاحتفاظ بالملف الأصلي أو نصّه الكامل.</p></div><span className="status-pill"><Icon name="lock" /> خصوصية حسب موافقتك</span></div>

    <div className="cv-upload-grid">
      <form className="cv-card upload-card" onSubmit={(event) => { event.preventDefault(); if (file) onUpload(file, share); }}>
        <div className="upload-icon"><Icon name="upload" /></div>
        <h3>رفع CV جديد</h3>
        <p>PDF أو TXT، بحد أقصى 8 MB و10 صفحات. الملفات المصورة بالكامل تحتاج OCR في المرحلة التالية.</p>
        <label className="file-picker"><input type="file" accept=".pdf,.txt,application/pdf,text/plain" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><span>{file ? file.name : "اختر الملف من جهازك"}</span></label>
        <label className="consent-box compact"><input type="checkbox" checked={share} onChange={(event) => setShare(event.target.checked)} /><span>أسمح للمشرف برؤية اسم الملف وملخّص التحليل. يمكنني سحب الإذن لاحقاً.</span></label>
        <button className="primary-button full-button" disabled={!file || uploading}>{uploading ? "جارٍ المسح والتحليل..." : "رفع وتحليل الـCV"}<Icon name="spark" /></button>
      </form>

      <div className="cv-card">
        <div className="panel-header"><div className="panel-title"><h3>ملفاتي المرفوعة</h3><p>كل مستخدم يرى ملفاته فقط ويختار أي ملف للمطابقة.</p></div><span className="pill">{cvs.length} ملفات</span></div>
        {cvs.length ? <div className="cv-record-list">{cvs.map((cv) => <article className={`cv-record ${cv.isActive ? "active" : ""}`} key={cv.id}>
          <div className="cv-record-head"><div className="document-tile"><Icon name="document" /></div><div><strong dir="ltr">{cv.fileName}</strong><span>{formatBytes(cv.sizeBytes)} · {formatDate(cv.createdAt)}</span></div>{cv.isActive && <span className="status-pill">CV المطابقة</span>}</div>
          <p>{cv.experienceSummary}</p>
          <div className="skill-tags">{cv.skills.slice(0, 9).map((skill) => <span className="skill-tag" key={skill}>{skill}</span>)}</div>
          <div className="cv-record-actions"><button className="small-button accept" disabled={cv.isActive} onClick={() => onUpdate(cv.id, { makeActive: true })}>{cv.isActive ? "مُعتمد حالياً" : "استخدمه للمطابقة"}</button><button className={`small-button ${cv.shareWithAdmin ? "reject" : ""}`} onClick={() => onUpdate(cv.id, { shareWithAdmin: !cv.shareWithAdmin })}>{cv.shareWithAdmin ? "إلغاء وصول الأدمن" : "السماح للأدمن"}</button></div>
        </article>)}</div> : <div className="mini-empty"><Icon name="document" /><strong>لا يوجد CV مرفوع بعد</strong><span>ارفع ملفك الأول ليتم استبدال البيانات التجريبية بتحليل خبرتك.</span></div>}
      </div>
    </div>

    <div className="cv-card cv-suggestions-panel">
      <div className="panel-header"><div className="panel-title"><h3>اقتراحات محسوبة</h3><p>لكل اقتراح سبب وأثر متوقع. القبول لا يغيّر الأصل.</p></div><span className="pill status-pill">{suggestions.length} اقتراحات</span></div>
      <div className="suggestions-list">{suggestions.map((suggestion) => {
        const decision = decisions[suggestion.id];
        return <article key={suggestion.id} className={`suggestion-card ${decision ?? ""}`}>
          <div className="suggestion-top"><div className="suggestion-title"><div className="impact-badge">+{suggestion.impact}%</div><div><h3>{suggestion.title}</h3><p>{suggestion.summary}</p></div></div><span className="pill">{suggestion.scope}</span></div>
          <div className="suggestion-reason"><strong>لماذا؟ </strong>{suggestion.reason}</div>
          <div className="suggestion-actions"><button className="small-button accept" onClick={() => onDecision(suggestion.id, "accepted")}>{decision === "accepted" ? "✓ تم الاعتماد" : "اعتماد الاقتراح"}</button><button className="small-button reject" onClick={() => onDecision(suggestion.id, "rejected")}>{decision === "rejected" ? "مرفوض" : "رفض"}</button></div>
        </article>;
      })}</div>
    </div>

    {isAdmin && <div className="cv-card admin-panel">
      <div className="panel-header"><div className="panel-title"><h3>لوحة الأدمن · ملفات بموافقة أصحابها</h3><p>{privateCount} ملفات خاصة مخفية بالكامل عن الأدمن.</p></div><span className="status-pill"><Icon name="shield" /> Consent enforced</span></div>
      {adminCvs.length ? <div className="admin-table"><div className="admin-table-row header"><span>المستخدم</span><span>الملف</span><span>المهارات</span><span>التاريخ</span></div>{adminCvs.map((cv) => <div className="admin-table-row" key={cv.id}><span dir="ltr">{cv.ownerEmail}</span><strong dir="ltr">{cv.fileName}</strong><span>{cv.skills.slice(0, 4).join("، ") || "لم تُستخرج مهارات"}</span><span>{formatDate(cv.createdAt)}</span></div>)}</div> : <div className="mini-empty"><Icon name="eye" /><strong>لا توجد ملفات مشتركة مع الأدمن</strong><span>لن يظهر أي ملف هنا قبل موافقة صاحبه الصريحة.</span></div>}
    </div>}
  </>;
}

function ApplicationsView({ applications, queueItems, consentText, busy, onQueueAction, onFindJobs, onInterview }: { applications: ApplicationRecord[]; queueItems: QueueItem[]; consentText: string; busy: boolean; onQueueAction: (action: string, extras?: Record<string, unknown>) => Promise<void>; onFindJobs: () => void; onInterview: () => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const actionable = queueItems.filter((item) => item.status === "prepared");
  function toggle(id: string) { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); }
  return <>
    <div className="section-heading"><div><h2>مركز التقديم اليومي</h2><p>JobPilot يجهّز أفضل 5 فرص ومسوداتها؛ أنت تراجع وتوافق وتُتم الإرسال على الموقع الرسمي.</p></div><button className="primary-button" disabled={busy} onClick={() => onQueueAction("prepare")}>{busy ? "جارٍ التجهيز..." : "جهّز دفعة اليوم"}<Icon name="spark" /></button></div>
    <div className="queue-safety"><Icon name="shield" /><div><strong>لا يوجد تقديم خفي أو تلقائي.</strong><span>فتح رابط الوظيفة لا يعني أن الطلب أُرسل. نغيّر الحالة إلى «تم الإرسال» فقط بعد تأكيدك.</span></div></div>
    <div className="queue-grid">
      <section className="panel queue-panel">
        <div className="panel-header"><div className="panel-title"><h3>دفعة جاهزة للمراجعة</h3><p>اختر المسودات التي راجعتها ثم وافق مرة واحدة على هذه الدفعة.</p></div><span className="pill">{queueItems.length} فرص</span></div>
        {queueItems.length ? <div className="queue-list">{queueItems.map((item) => <article className={`queue-item ${item.status}`} key={item.id}>
          <div className="queue-item-head"><label><input type="checkbox" disabled={item.status !== "prepared"} checked={selected.includes(item.id)} onChange={() => toggle(item.id)} /><span><strong dir="ltr">{item.jobTitle}</strong><small>{item.company} · {item.source} · تطابق {item.matchScore}%</small></span></label><span className="status-pill">{{ prepared: "مسودة", approved: "موافق عليها", opened: "فُتح الرابط", submitted: "تم الإرسال", skipped: "متجاوزة" }[item.status]}</span></div>
          <details><summary>عرض خطاب التقديم وإجابات الفرز</summary><pre>{item.coverLetter}</pre>{item.screeningAnswers.map((answer) => <div className="screening-answer" key={answer.question}><strong>{answer.question}</strong><p>{answer.answer}</p></div>)}</details>
          <div className="queue-actions">
            {(item.status === "approved" || item.status === "opened") && <a className="secondary-button" href={item.jobUrl} target="_blank" rel="noreferrer" onClick={() => void onQueueAction("opened", { ids: [item.id] })}>فتح الرابط الرسمي <Icon name="arrow" /></a>}
            {(item.status === "approved" || item.status === "opened") && <button className="small-button accept" onClick={() => onQueueAction("submitted", { ids: [item.id] })}>أرسلت الطلب فعلاً</button>}
            {item.status !== "submitted" && <button className="small-button reject" onClick={() => onQueueAction("skipped", { ids: [item.id] })}>تجاوز</button>}
          </div>
        </article>)}</div> : <div className="mini-empty"><Icon name="send" /><strong>لا توجد دفعة بعد</strong><span>ارفع CV وحدّث الوظائف، ثم اضغط «جهّز دفعة اليوم».</span></div>}
        {actionable.length > 0 && <div className="batch-consent"><label className="consent-box"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>{consentText || "راجعت المسودات المختارة وأوافق على فتح روابطها الرسمية."}</span></label><button className="primary-button full-button" disabled={!consent || !selected.length || busy} onClick={() => onQueueAction("approve", { ids: selected, consent: true }).then(() => { setSelected([]); setConsent(false); })}>اعتماد {selected.length} مسودات</button></div>}
      </section>
      <aside className="cv-card linkedin-import"><div className="panel-title"><h3>إضافة رابط LinkedIn يدوياً</h3><p>الصق رابط إعلان رسمي. لا نكشط LinkedIn ولا نشغّل بوتاً على حسابك.</p></div><input value={linkedInUrl} onChange={(event) => setLinkedInUrl(event.target.value)} placeholder="https://www.linkedin.com/jobs/view/..." dir="ltr" /><button className="secondary-button full-button" disabled={!linkedInUrl || busy} onClick={() => onQueueAction("import_linkedin", { url: linkedInUrl }).then(() => setLinkedInUrl(""))}>إضافة إلى المركز</button><div className="privacy-note"><Icon name="lock" /><span>ستبقى خطوة التقديم داخل LinkedIn بيدك حفاظاً على الحساب والامتثال لشروط المنصة.</span></div></aside>
    </div>
    <div className="section-heading history-heading"><div><h2>سجل الطلبات السابق</h2><p>الطلبات التي بدأت متابعتها من الواجهة القديمة.</p></div><button className="secondary-button" onClick={onFindJobs}>استكشف الفرص</button></div>
    <div className="panel">
      {applications.length ? <div className="applications-list">{applications.map((application) => <div className="application-row" key={application.id}>
        <div className="application-main"><div className="company-logo" style={{ "--logo-color": "#1a5b46" } as CSSProperties}>{application.company.charAt(0)}</div><div><strong>{application.jobTitle}</strong><span>{application.company} · مراجعة {application.reviewScore}% · تطابق {application.matchScore}%</span></div></div>
        <div className="application-status"><small>{formatDate(application.appliedAt)}</small><span className="status-pill">{application.status === "submitted" ? "تم الإرسال" : "قيد المتابعة"}</span><button className="small-button accept" onClick={onInterview}>حضّر للمقابلة</button></div>
      </div>)}</div> : <div className="empty-state"><div><div className="empty-illustration"><Icon name="send" /></div><h3>لم تقدّم بعد</h3><p>اختر فرصة قوية، راجع تحليل الجودة، ثم وافق صراحةً. عندها فقط يُحفظ الطلب هنا.</p><button className="secondary-button" onClick={onFindJobs}>استكشف الفرص</button></div></div>}
    </div>
  </>;
}

function InterviewView({ application, openQuestion, onToggleQuestion, mockAnswer, onMockAnswer, evaluation, onEvaluate, onFindJobs }: { application?: ApplicationRecord; openQuestion: string; onToggleQuestion: (id: string) => void; mockAnswer: string; onMockAnswer: (value: string) => void; evaluation: { score: number; message: string } | null; onEvaluate: () => void; onFindJobs: () => void }) {
  if (!application) return <><div className="section-heading"><div><h2>التحضير يبدأ بعد التقديم</h2><p>ننشئ حزمة مخصصة فقط للوظائف التي وافقت على التقديم إليها.</p></div></div><div className="panel empty-state"><div><div className="empty-illustration"><Icon name="message" /></div><h3>لا توجد حزمة مقابلة بعد</h3><p>بعد حفظ أول طلب، ستظهر هنا أسئلة عامة وتقنية وإجابات مقترحة مبنية حصراً على خبرتك المسجلة.</p><button className="secondary-button" onClick={onFindJobs}>اختر فرصة مناسبة</button></div></div></>;
  return <>
    <div className="section-heading"><div><h2>حزمة مقابلة: <span dir="ltr">{application.jobTitle}</span></h2><p>{application.company} · تم توليد الأسئلة من متطلبات الوظيفة والحقائق الموثقة في ملفك.</p></div><span className="status-pill"><Icon name="shield" /> دون ادعاءات جديدة</span></div>
    <div className="interview-layout">
      <div className="interview-card">
        <div className="panel-header"><div className="panel-title"><h3>أسئلة متوقعة وإجابات مقترحة</h3><p>استخدم الإجابات للتدريب، وعدّل أسلوبك من دون إضافة معلومات غير صحيحة.</p></div></div>
        <div className="question-list">{interviewQuestions.map((item) => { const open = openQuestion === item.id; return <div className="question-card" key={item.id}><button className={`question-button ${open ? "open" : ""}`} onClick={() => onToggleQuestion(open ? "" : item.id)}><span><span className="status-pill">{item.type}</span> <span dir="ltr">{item.question}</span></span><Icon name="chevron" /></button>{open && <div className="answer-box" dir="ltr">{item.answer}<div className="answer-note" dir="rtl"><Icon name="shield" /><span>هذه الإجابة تستخدم فقط خبراتك ومشاريعك المسجلة في JobPilot.</span></div></div>}</div>; })}</div>
      </div>
      <div className="interview-card mock-card">
        <div className="panel-header"><div className="panel-title"><h3>مقابلة وهمية سريعة</h3><p>أجب بالإنجليزية أو العربية وسنقيّم البنية والأدلة.</p></div></div>
        <div className="mock-prompt"><strong dir="ltr">Tell me about a web project you are proud of.</strong></div>
        <textarea value={mockAnswer} onChange={(event) => onMockAnswer(event.target.value)} placeholder="اكتب إجابتك هنا..." aria-label="إجابة المقابلة الوهمية" />
        <button className="primary-button full-button" onClick={onEvaluate} disabled={!mockAnswer.trim()}>قيّم إجابتي <Icon name="chart" /></button>
        {evaluation && <div className="evaluation"><div className="evaluation-head"><strong>تقييم الإجابة</strong><span className="evaluation-score">{evaluation.score}/100</span></div><p>{evaluation.message}</p></div>}
      </div>
    </div>
  </>;
}

function EmailView({ settings, messages, syncing, onSave, onConnect, onSync }: { settings: EmailSettings; messages: EmailMessage[]; syncing: boolean; onSave: (settings: EmailSettings) => void; onConnect: (provider: "gmail" | "outlook") => void; onSync: () => void }) {
  const [emailAddress, setEmailAddress] = useState(settings.emailAddress);
  const [provider, setProvider] = useState<"gmail" | "outlook" | "">(settings.provider);
  const connected = settings.status === "connected";
  return <>
    <div className="section-heading"><div><h2>ردود الشركات تصل إليك ولا تضيع</h2><p>نستخدم بريدك في الطلبات الجديدة، وبعد الربط نعرض الرسائل المرتبطة بالتوظيف داخل JobPilot.</p></div><span className={`status-pill ${connected ? "" : "muted-status"}`}>{connected ? "صندوق البريد مربوط" : "ينتظر الربط"}</span></div>
    <div className="email-layout">
      <div className="cv-card email-settings-card">
        <div className="panel-header"><div className="panel-title"><h3>بريد التقديم</h3><p>هذا هو البريد الذي تراه الشركات في الطلبات الجديدة.</p></div></div>
        <label className="field-label">عنوان البريد<input type="email" value={emailAddress} onChange={(event) => setEmailAddress(event.target.value)} placeholder="name@example.com" dir="ltr" /></label>
        <div className="provider-grid">
          <button className={`provider-button ${provider === "gmail" ? "selected" : ""}`} onClick={() => setProvider("gmail")}><span className="provider-mark gmail">G</span><span><strong>Gmail</strong><small>Google Workspace أيضاً</small></span></button>
          <button className={`provider-button ${provider === "outlook" ? "selected" : ""}`} onClick={() => setProvider("outlook")}><span className="provider-mark outlook">O</span><span><strong>Outlook</strong><small>Microsoft 365 أيضاً</small></span></button>
        </div>
        <button className="secondary-button full-button" disabled={!emailAddress || !provider} onClick={() => onSave({ emailAddress, provider, status: "saved" })}>حفظ البريد</button>
        <button className="primary-button full-button" disabled={!provider} onClick={() => provider && onConnect(provider)}>{connected ? "إعادة ربط صندوق البريد" : "ربط صندوق الوارد بأمان"}<Icon name="inbox" /></button>
        <div className="privacy-note"><Icon name="shield" /><span>صلاحية قراءة فقط للرسائل. لا يستطيع JobPilot إرسال أو حذف البريد، ويمكنك إلغاء الربط.</span></div>
      </div>

      <div className="cv-card inbox-card">
        <div className="panel-header"><div className="panel-title"><h3>ردود الشركات</h3><p>رسائل المقابلات والتوظيف خلال آخر 60 يوماً.</p></div><button className="small-button accept" disabled={!connected || syncing} onClick={onSync}><Icon name="refresh" />{syncing ? "جارٍ المزامنة..." : "مزامنة الآن"}</button></div>
        {messages.length ? <div className="message-list">{messages.map((message) => <article className={`message-row ${message.isRead ? "" : "unread"}`} key={message.id}><div className="message-avatar">{message.sender.charAt(0).toUpperCase()}</div><div><strong>{message.subject}</strong><span dir="ltr">{message.sender}</span><p>{message.snippet}</p></div><time>{formatDate(message.receivedAt)}</time></article>)}</div> : <div className="mini-empty"><Icon name="inbox" /><strong>{connected ? "لا توجد ردود مرتبطة بالتوظيف بعد" : "اربط Gmail أو Outlook أولاً"}</strong><span>{connected ? "اضغط مزامنة الآن لجلب أحدث الردود." : "بعد الربط ستظهر هنا رسائل الشركات والمقابلات."}</span></div>}
      </div>
    </div>
  </>;
}

function ReviewModal({ job, consent, onConsent, submitting, onClose, onSubmit, acceptedCount }: { job: Job; consent: boolean; onConsent: (value: boolean) => void; submitting: boolean; onClose: () => void; onSubmit: () => void; acceptedCount: number }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title">
      <div className="modal-header"><div><h2 id="review-title">المراجعة الذكية قبل التقديم</h2><p><span dir="ltr">{job.title}</span> · {job.company}</p></div><button className="close-button" onClick={onClose} aria-label="إغلاق"><Icon name="close" /></button></div>
      <div className="modal-body">
        <div className="review-score-card"><div className="score-ring" style={{ "--score": job.quality } as CSSProperties}><strong>{job.quality}</strong></div><div><h3>جودة الطلب</h3><p>طلب قوي ويمكن تقديمه بعد مراجعة التنبيه والموافقة.</p></div></div>
        <div>
          <div className="review-items">
            <ReviewItem title="تطابق الخبرة" detail={`${job.match}% من المتطلبات الأساسية مدعوم بخبرتك المسجلة.`} />
            <ReviewItem title="الـCV الأصلي" detail="أرفق ملفك بنفسك على موقع الشركة عند الحاجة." />
            <ReviewItem title="الحقائق والادعاءات" detail="لم نضف مهارات أو إنجازات أو سنوات خبرة غير موثقة." />
            <ReviewItem title="التحسينات الاختيارية" detail={`${acceptedCount} اقتراحات معتمدة. اعتمادها يسمح بإعداد مسودة منفصلة ولا يغيّر الأصل.`} />
            <ReviewItem title="تنبيه يحتاج قرارك" detail={job.gaps[0]} warning />
          </div>
          <label className="consent-box"><input type="checkbox" checked={consent} onChange={(event) => onConsent(event.target.checked)} /><span><strong>أوافق على حفظ الطلب وفتح رابط التقديم إن وُجد.</strong><br/>سأكمل التقديم بنفسي على موقع الشركة. لا يرسل JobPilot أي طلب تلقائياً.</span></label>
        </div>
      </div>
      <div className="modal-footer"><small><Icon name="shield" /> يُسجّل قرار الموافقة مع الوقت لأغراض التدقيق.</small><div className="modal-actions"><button className="secondary-button" onClick={onClose}>ليس الآن</button><button className="primary-button" onClick={onSubmit} disabled={!consent || submitting}>{submitting ? "جارٍ الحفظ..." : job.url ? "حفظ وفتح صفحة التقديم" : "حفظ الطلب"}<Icon name="send" /></button></div></div>
    </section>
  </div>;
}

function ReviewItem({ title, detail, warning }: { title: string; detail: string; warning?: boolean }) {
  return <div className={`review-item ${warning ? "warning" : ""}`}><div className="review-item-icon"><Icon name={warning ? "warning" : "check"} /></div><div><strong>{title}</strong><span>{detail}</span></div></div>;
}

function formatDate(value: string) {
  try { return new Intl.DateTimeFormat("ar-LB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
  catch { return value; }
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
