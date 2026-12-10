/**
 * VisaReadinessCard.tsx
 * Visa Readiness metric card with circular progress donut, steps breakdown, and action buttons.
 * Matches the reference design (Desktop & Mobile).
 */
import React from 'react';

export interface VisaReadinessCardProps {
  score?: number; // e.g. 72
  completedSteps?: number; // e.g. 8
  totalSteps?: number; // e.g. 11
  inProgressCount?: number; // e.g. 2
  pendingCount?: number; // e.g. 1
  notStartedCount?: number; // e.g. 0
  onViewDetails?: () => void;
  onContinueChecklist?: () => void;
}

export const VisaReadinessCard: React.FC<VisaReadinessCardProps> = ({
  score = 0,
  completedSteps = 0,
  totalSteps = 11,
  inProgressCount = 0,
  pendingCount = 0,
  notStartedCount = 11,
  onViewDetails,
  onContinueChecklist,
}) => {
  // SVG Donut calculation
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-[24px] border border-[#dccaf7]/70 p-5 sm:p-7 shadow-[0_16px_40px_-18px_rgba(67,15,122,0.12),0_2px_6px_rgba(0,0,0,0.02)] hover:shadow-[0_24px_50px_-16px_rgba(67,15,122,0.2)] hover:border-[#c4a6f0] transition-all duration-300">
      {/* Top Tag */}
      <div className="flex items-center justify-between mb-4 sm:mb-5">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f7f2fe] text-[11px] font-extrabold uppercase text-[#430f7a] tracking-wider border border-[#dccaf7]/80">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00b070]" />
          VISA READINESS
        </span>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-6 lg:gap-8">
        {/* Left: Circular Progress Ring */}
        <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
            <defs>
              <linearGradient id="azTravellerRing" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00b070" />
                <stop offset="100%" stopColor="#581db5" />
              </linearGradient>
            </defs>
            {/* Background Track */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#eee3fc"
              strokeWidth="11"
              strokeLinecap="round"
            />
            {/* Animated Progress Ring */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="url(#azTravellerRing)"
              strokeWidth="11"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none">
            <span className="text-2xl sm:text-3xl font-black text-[#1b1233] tracking-tight leading-none tabular-nums">
              {score}%
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#675f80] mt-1">
              Ready
            </span>
          </div>
        </div>

        {/* Right: Progress Headline & Metrics */}
        <div className="flex-1 w-full space-y-4 sm:space-y-5 text-center md:text-left">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1b1233] tracking-tight">
              {score > 0 ? 'Good progress! ' : 'Assessment Ready: '}
              <span className="text-[#581db5] font-extrabold">
                {completedSteps} of {totalSteps} steps completed.
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[#675f80] font-medium mt-1">
              {score > 0 ? "Keep going, you're almost there!" : "Start your 11-point audit to calculate official visa readiness."}
            </p>
          </div>

          {/* Horizontal Progress Bar */}
          <div className="w-full bg-[#f7f2fe] rounded-full h-2 sm:h-2.5 overflow-hidden">
            <div
              className="progress-animate bg-gradient-to-r from-[#00b070] to-[#581db5] h-full rounded-full transition-all duration-700 ease-out"
              style={{ width: score > 0 ? `${Math.min(Math.max(score, 5), 100)}%` : '0%' }}
            />
          </div>

          {/* 4 Metrics Columns */}
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#f7f2fe]">
            <div>
              <div className="text-base sm:text-lg font-black text-[#1b1233] leading-tight tabular-nums">
                {completedSteps}
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-[#675f80] mt-0.5">
                Completed
              </div>
            </div>

            <div>
              <div className="text-base sm:text-lg font-black text-[#1b1233] leading-tight tabular-nums">
                {inProgressCount}
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-[#675f80] mt-0.5">
                In Progress
              </div>
            </div>

            <div>
              <div className="text-base sm:text-lg font-black text-[#1b1233] leading-tight tabular-nums">
                {pendingCount}
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-[#675f80] mt-0.5">
                Pending
              </div>
            </div>

            <div>
              <div className="text-base sm:text-lg font-black text-[#1b1233] leading-tight tabular-nums">
                {notStartedCount}
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-[#675f80] mt-0.5">
                Not Started
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-3 mt-6 pt-5 border-t border-[#f7f2fe]">
        <button
          type="button"
          onClick={onViewDetails}
          className="w-full sm:w-auto flex-1 px-5 py-2.5 rounded-full border border-[#dccaf7] text-[#430f7a] bg-white hover:bg-[#f7f2fe] hover:border-[#581db5] font-bold text-xs sm:text-sm text-center transition-all cursor-pointer shadow-2xs"
        >
          View Details
        </button>
        <button
          type="button"
          onClick={onContinueChecklist}
          className="w-full sm:w-auto flex-1 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#430f7a] via-[#581db5] to-[#6c22c3] hover:from-[#4f118c] hover:to-[#892dd8] text-white font-bold text-xs sm:text-sm text-center transition-all cursor-pointer shadow-[0_8px_22px_-6px_rgba(88,29,181,0.5)]"
        >
          Continue Checklist
        </button>
      </div>
    </div>
  );
};
export default VisaReadinessCard;
