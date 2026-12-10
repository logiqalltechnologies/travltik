/**
 * DashboardOverview.tsx
 * Primary Overview Section of User Dashboard matching the reference design.
 * Features:
 * 1. Visa Readiness Card (72% circular progress ring) + Upcoming Appointment
 * 2. Quick Access 6-card grid
 * 3. My Applications 5-stage stepper tracker
 * 4. Important Reminders, Recommended for You & Trust Badges
 * 5. IELTS scorecard & vault readiness preview
 */
import React from "react";
import { VisaReadinessCard } from "../../dashboard/VisaReadinessCard";
import { UpcomingAppointment } from "../../dashboard/UpcomingAppointment";
import { QuickAccessGrid } from "../../dashboard/QuickAccessGrid";
import type { QuickAccessItem } from "../../dashboard/QuickAccessGrid";
import { MyApplications, defaultDemoCase } from "../../dashboard/MyApplications";
import type { ApplicationCase } from "../../dashboard/MyApplications";
import { Reminders } from "../../dashboard/Reminders";
import { IeltsScorecard } from "../components/IeltsScorecard";
import type { IeltsScore } from "../types";

export function DashboardOverview({
  userDisplayName,
  comprehensiveAuditMetrics,
  visasProcessingState,
  luggageProgress,
  documents,
  hasIeltsScore,
  overallBand,
  ieltsScore,
  handleUpdateIelts,
  hasVaultPassword,
  isVaultUnlocked,
  setActiveTab,
  setSelectedApplicationId
}: {
  userDisplayName: string;
  comprehensiveAuditMetrics: { score: number; isUnselected: boolean; missingProofs?: any[] };
  visasProcessingState: any[];
  luggageProgress: { packed: number; total: number; percent: number };
  documents: any[];
  hasIeltsScore: boolean;
  overallBand: string;
  ieltsScore: IeltsScore;
  handleUpdateIelts: (score: IeltsScore) => void;
  hasVaultPassword: boolean | null;
  isVaultUnlocked: boolean;
  setActiveTab: (tab: string) => void;
  setSelectedApplicationId: (id: string | null) => void;
}) {
  // Format applications for MyApplications component
  const formattedApps: ApplicationCase[] = (visasProcessingState && visasProcessingState.length > 0)
    ? visasProcessingState.map((v: any, idx: number) => ({
        id: v.id || `case-${idx}`,
        trackingId: v.trackingId || `TT${Math.floor(100000 + Math.random() * 900000)}`,
        destination: v.destination || 'Destination',
        destinationFlag: v.destinationFlag || '✈️',
        visaType: v.visaType || `${v.destination || ''} Visa`,
        status: v.status || 'In Progress',
        stage: v.stage || 'Document Verification',
        progress: typeof v.progress === 'number' ? v.progress : 25,
        submittedAt: v.submittedAt || v.appliedDate || 'Recently',
        thumbnailUrl: v.thumbnailUrl || ''
      }))
    : [];

  // Quick Access navigation router (fixed exact tab IDs matching UserDashboard)
  const handleQuickAccessClick = (item: QuickAccessItem) => {
    if (item.id === 'visa-readiness') {
      setActiveTab('visa-readiness');
    } else if (item.id === 'doc-checklist') {
      setActiveTab('scanned-documents');
    } else if (item.id === 'app-tracking') {
      setActiveTab('cases');
    } else if (item.id === 'travel-planner') {
      setActiveTab('predeparture');
    } else if (item.href) {
      window.location.href = item.href;
    }
  };

  const isUnselected = comprehensiveAuditMetrics?.isUnselected ?? true;
  const calculatedScore = (!isUnselected && comprehensiveAuditMetrics?.score) ? comprehensiveAuditMetrics.score : 0;

  const pillars = (comprehensiveAuditMetrics as any)?.pillars || [];
  let completedSteps = 0;
  let inProgressCount = 0;
  let notStartedCount = 0;

  if (isUnselected || pillars.length === 0) {
    completedSteps = 0;
    inProgressCount = 0;
    notStartedCount = 11;
  } else {
    pillars.forEach((p: any) => {
      if (p.score === p.max && p.score > 0) {
        completedSteps++;
      } else if (p.score > 0) {
        inProgressCount++;
      } else {
        notStartedCount++;
      }
    });
  }
  const pendingCount = (comprehensiveAuditMetrics?.missingProofs?.length && !isUnselected)
    ? Math.min(comprehensiveAuditMetrics.missingProofs.length, Math.max(0, 11 - completedSteps - inProgressCount))
    : 0;

  // Check for real booked consultation in localStorage
  const upcomingConsultation = typeof window !== 'undefined' ? (() => {
    try {
      const saved = localStorage.getItem('travltik_consultations') || localStorage.getItem('booked_consultations') || localStorage.getItem('user_consultations');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed[0];
        }
      }
    } catch (_) {}
    return null;
  })() : null;

  return (
    <div className="space-y-6 sm:space-y-7 animate-fade-up">
      {/* ── LANDING-STYLE WELCOME HERO BANNER ── */}
      <section className="relative overflow-hidden rounded-[28px] bg-white border border-[#dccaf7]/80 shadow-[0_20px_50px_-20px_rgba(67,15,122,0.16)] p-6 sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#eee3fc]/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 w-64 h-64 rounded-full bg-[#e2f7ee]/80 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#eee3fc] text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#430f7a]">
                <span className="w-2 h-2 rounded-full bg-[#00b070] shadow-[0_0_0_4px_rgba(0,176,112,0.2)]" />
                Traveller Workspace · Escrow Protected
              </span>
              {formattedApps.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e2f7ee] border border-[#00b070]/25 text-[11px] font-bold text-[#008f5a]">
                  {formattedApps.length} Active {formattedApps.length === 1 ? "Application" : "Applications"}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#1b1233] tracking-[-0.03em] leading-[1.15]">
              Your global move,{" "}
              <span className="text-[#581db5] italic font-semibold" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
                {userDisplayName || "Traveller"}
              </span>
            </h1>

            <p className="text-xs sm:text-sm font-medium text-[#675f80] leading-relaxed max-w-xl">
              Check your 11-point Visa Readiness score, manage protected documents, and book licensed experts with 100% milestone escrow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="/visa"
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#430f7a] via-[#581db5] to-[#6c22c3] hover:from-[#4f118c] hover:to-[#892dd8] text-white text-xs font-bold shadow-[0_8px_22px_-6px_rgba(88,29,181,0.5)] hover:-translate-y-0.5 transition-all"
            >
              Explore Visas →
            </a>
            <button
              type="button"
              onClick={() => setActiveTab('scanned-documents')}
              className="px-5 py-2.5 rounded-full bg-white border border-[#dccaf7] hover:border-[#581db5] hover:bg-[#f7f2fe] text-[#430f7a] text-xs font-bold transition-all cursor-pointer"
            >
              Open Vault
            </button>
          </div>
        </div>
      </section>

      {/* ── 1. TOP GRID: VISA READINESS & UPCOMING APPOINTMENT ── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        {/* Visa Readiness Card (8 cols) */}
        <div className="lg:col-span-8">
          <VisaReadinessCard
            score={calculatedScore}
            completedSteps={completedSteps}
            totalSteps={11}
            inProgressCount={inProgressCount}
            pendingCount={pendingCount}
            notStartedCount={notStartedCount}
            onViewDetails={() => setActiveTab('visa-readiness')}
            onContinueChecklist={() => setActiveTab(formattedApps.length > 0 ? 'cases' : 'visa-readiness')}
          />
        </div>

        {/* Upcoming Appointment Card (4 cols) */}
        <div className="lg:col-span-4">
          <UpcomingAppointment
            hasAppointment={Boolean(upcomingConsultation)}
            title={upcomingConsultation?.serviceName || upcomingConsultation?.title || "No Consultations Scheduled"}
            dateTime={upcomingConsultation?.dateTime || upcomingConsultation?.date || ""}
            onViewAppointment={() => setActiveTab('consultations')}
          />
        </div>
      </section>

      {/* ── 2. QUICK ACCESS GRID ── */}
      <QuickAccessGrid onItemClick={handleQuickAccessClick} />

      {/* ── 3. MY APPLICATIONS ── */}
      <MyApplications
        applications={formattedApps}
        onViewAll={() => setActiveTab('cases')}
        onApplyNew={() => { window.location.href = '/visa'; }}
      />

      {/* ── 4. IMPORTANT REMINDERS, RECOMMENDED & TRUST BADGES ── */}
      <Reminders
        onViewAllReminders={() => setActiveTab('scanned-documents')}
        onViewAllRecommendations={() => setActiveTab('consultations')}
        onReminderClick={() => setActiveTab('scanned-documents')}
        onRecommendationClick={() => setActiveTab('consultations')}
      />

      {/* Optional IELTS band preview if user has test scores */}
      {hasIeltsScore && (
        <div className="max-w-md">
          <IeltsScorecard
            ieltsScore={ieltsScore}
            hasIeltsScore={hasIeltsScore}
            overallBand={overallBand}
            handleUpdateIelts={handleUpdateIelts}
          />
        </div>
      )}
    </div>
  );
}
export default DashboardOverview;
