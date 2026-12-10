import React, { useMemo } from "react";
import { Calendar, Lock, Briefcase, Plane, Bookmark, ShieldCheck, ArrowUpRight } from "lucide-react";

interface ConsultationsProps {
    activeTab: string;
    setActiveTab?: (tab: string) => void;
}

const CARD_CLS = "bg-white/95 backdrop-blur-sm rounded-[24px] border border-[#dccaf7]/70 p-7 sm:p-8 shadow-[0_16px_40px_-18px_rgba(67,15,122,0.12)] animate-fade-up";
const BTN_PRIMARY = "inline-flex items-center gap-2 bg-gradient-to-r from-[#430f7a] via-[#581db5] to-[#6c22c3] hover:from-[#4f118c] hover:to-[#892dd8] text-white px-6 py-2.5 rounded-full text-xs font-extrabold shadow-[0_8px_22px_-6px_rgba(88,29,181,0.5)] hover:-translate-y-0.5 transition-all cursor-pointer";

export const Consultations: React.FC<ConsultationsProps> = ({ activeTab, setActiveTab }) => {
    const savedExperts = useMemo(() => {
        if (typeof window === "undefined") return [];
        try {
            const raw = localStorage.getItem("saved_experts") || localStorage.getItem("favourite_experts") || "[]";
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }, [activeTab]);

    if (activeTab === "consultations") {
        return (
            <div className={`${CARD_CLS} text-center space-y-4`}>
                <div className="w-14 h-14 rounded-2xl bg-[#f7f2fe] border border-[#dccaf7] text-[#581db5] flex items-center justify-center mx-auto">
                    <Calendar className="w-7 h-7" />
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#1b1233] tracking-tight">1-on-1 Service Provider Consultation Schedule</h3>
                <p className="text-xs sm:text-sm font-medium text-[#675f80] max-w-md mx-auto">
                    View your upcoming video advisory calls with OISC, RCIC, MARA &amp; Bar-licensed immigration consultants.
                </p>
                <div className="pt-2">
                    <a href="/find-experts" className={BTN_PRIMARY}>
                        <span>Book New 1-on-1 Session</span>
                        <ArrowUpRight className="w-4 h-4" />
                    </a>
                </div>
            </div>
        );
    }

    if (activeTab === "favourite-experts") {
        return (
            <div className={`${CARD_CLS} space-y-6`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#f7f2fe] pb-4">
                    <div>
                        <h3 className="text-lg sm:text-xl font-extrabold text-[#1b1233] flex items-center gap-2 tracking-tight">
                            <Bookmark className="w-5 h-5 text-[#581db5]" /> Saved Service Providers
                        </h3>
                        <p className="text-xs text-[#675f80] font-medium mt-0.5">Compare shortlisted licensed visa consultants before booking into escrow.</p>
                    </div>
                    <a href="/find-experts" className={BTN_PRIMARY}>
                        <span>Browse Verified Experts</span>
                        <ArrowUpRight className="w-4 h-4" />
                    </a>
                </div>

                {savedExperts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {savedExperts.map((exp: any, i: number) => (
                            <div key={exp.id || i} className="p-4 rounded-2xl border border-[#dccaf7]/70 bg-[#f7f2fe]/45 space-y-2">
                                <h4 className="text-sm font-extrabold text-[#1b1233]">{exp.name || exp.business_name || "Verified Consultant"}</h4>
                                <p className="text-xs text-[#675f80]">{exp.role || exp.city || "Immigration Specialist"}</p>
                                <a href={`/expert/${exp.id || "expert"}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#581db5] hover:underline">
                                    View Profile →
                                </a>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="p-10 text-center rounded-2xl border border-[#dccaf7]/70 bg-[#f7f2fe]/35 space-y-3">
                        <Bookmark className="w-10 h-10 text-[#9a6bdc] mx-auto" />
                        <h4 className="text-sm sm:text-base font-extrabold text-[#1b1233]">No Saved Consultants Yet</h4>
                        <p className="text-xs text-[#675f80] max-w-md mx-auto">
                            Shortlist verified MARA, RCIC, and OISC experts from our directory to compare fees and reviews here.
                        </p>
                    </div>
                )}
            </div>
        );
    }

    if (activeTab === "escrow-milestones") {
        return (
            <div className={`${CARD_CLS} space-y-6`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f7f2fe] pb-4">
                    <div>
                        <h3 className="text-lg sm:text-xl font-extrabold text-[#1b1233] flex items-center gap-2 tracking-tight">
                            <Lock className="w-5 h-5 text-[#581db5]" /> Abroad Zen 100% Escrow Protection
                        </h3>
                        <p className="text-xs text-[#675f80] font-medium mt-0.5">Your funds remain safely locked in escrow and are only released upon milestone completion.</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 bg-[#e2f7ee] text-[#008f5a] text-xs font-black px-3.5 py-1.5 rounded-full border border-[#00b070]/30 self-start sm:self-auto">
                        <ShieldCheck className="w-4 h-4" /> 100% Money-Back Protection
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-5 bg-[#f7f2fe]/60 rounded-2xl border border-[#dccaf7]/70 space-y-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#581db5]">1st installment of payment</span>
                        <h4 className="font-extrabold text-[#1b1233]">AI &amp; Legal Quality Audit</h4>
                        <p className="text-[#675f80] text-[11px]">Released when all mandatory checklist items are verified.</p>
                    </div>
                    <div className="p-5 bg-[#f7f2fe]/60 rounded-2xl border border-[#dccaf7]/70 space-y-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#581db5]">02nd installment of payment</span>
                        <h4 className="font-extrabold text-[#1b1233]">Embassy / VFS Filing</h4>
                        <p className="text-[#675f80] text-[11px]">Released when official visa submission receipt is generated.</p>
                    </div>
                    <div className="p-5 bg-[#f1fbf6] rounded-2xl border border-[#00b070]/25 space-y-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#008f5a]">Final payment</span>
                        <h4 className="font-extrabold text-[#1b1233]">Visa Decision Clearance</h4>
                        <p className="text-[#675f80] text-[11px]">Released upon decision outcome and delivery.</p>
                    </div>
                </div>
                <p className="text-[11px] text-[#675f80] italic mt-3">
                    *(All milestone and payment percentages shall be decided and mutually agreed upon between the consultant and applicant before starting the process)
                </p>
            </div>
        );
    }

    if (activeTab === "travel-history" || activeTab === "visa-history") {
        return (
            <div className={`${CARD_CLS} text-center space-y-4`}>
                <div className="w-14 h-14 rounded-2xl bg-[#f7f2fe] border border-[#dccaf7] text-[#581db5] flex items-center justify-center mx-auto">
                    <Plane className="w-7 h-7" />
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#1b1233] tracking-tight">Your International Travel History</h3>
                <p className="text-xs sm:text-sm font-medium text-[#675f80] max-w-md mx-auto">
                    Track your past visas, entry/exit stamps, and international journeys to strengthen your visa readiness footprint.
                </p>
                <div className="pt-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab ? setActiveTab("scanned-documents") : (window.location.href = "/traveller/dashboard?tab=scanned-documents")}
                        className={BTN_PRIMARY}
                    >
                        <span>Upload Passport Stamps in Document Vault</span>
                        <ArrowUpRight className="w-4 h-4" />
                    </button>
                </div>
            </div>
        );
    }

    // Generic Fallback View
    return (
        <div className={`${CARD_CLS} text-center space-y-4`}>
            <div className="w-14 h-14 rounded-2xl bg-[#f7f2fe] border border-[#dccaf7] text-[#581db5] flex items-center justify-center mx-auto">
                <Briefcase className="w-7 h-7" />
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#1b1233] capitalize tracking-tight">{activeTab.replace('-', ' ')} Portal</h3>
            <p className="text-xs sm:text-sm font-medium text-[#675f80] max-w-md mx-auto">
                All your active {activeTab.replace('-', ' ')} records are synchronized in real-time with your Abroad Zen profile.
            </p>
            <a href="/find-experts" className={BTN_PRIMARY}>
                <span>Connect with Service Provider</span>
                <ArrowUpRight className="w-4 h-4" />
            </a>
        </div>
    );
};
export default Consultations;
