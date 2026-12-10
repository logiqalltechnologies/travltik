import React, { useState, useRef, useEffect, useMemo } from "react";
import { Menu, Search, Bell, ChevronDown, ChevronRight, User, FileText, Briefcase, Settings, LogOut, X } from "lucide-react";

export function DashboardHeader({
  dashboardSearch,
  setDashboardSearch,
  setIsMobileSidebarOpen,
  setActiveTab,
  profilePhoto,
  fullName,
  userDisplayName,
  handleLogout,
  email,
  allNavItems = [],
  visasProcessingState = [],
  setSelectedApplicationId
}: {
  dashboardSearch: string;
  setDashboardSearch: (val: string) => void;
  setIsMobileSidebarOpen: (val: boolean) => void;
  setActiveTab: (tab: string) => void;
  profilePhoto?: string;
  fullName: string;
  userDisplayName: string;
  handleLogout?: () => void;
  email?: string;
  allNavItems?: Array<{ id: string; label: string }>;
  visasProcessingState?: any[];
  setSelectedApplicationId?: (id: string | null) => void;
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setIsSearchFocused(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchFocused(true);
      } else if (event.key === "Escape") {
        setIsSearchFocused(false);
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const quickResults = useMemo(() => {
    const q = dashboardSearch.trim().toLowerCase();
    const tabMatches = allNavItems
      .filter((item) => !q || item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q))
      .slice(0, q ? 5 : 4)
      .map((item) => ({ type: "tab" as const, id: item.id, label: item.label, sub: "Jump to section" }));

    if (!q) return tabMatches;

    const appMatches = (visasProcessingState || [])
      .filter((app: any) =>
        (app.destination || "").toLowerCase().includes(q) ||
        (app.visaType || "").toLowerCase().includes(q) ||
        (app.trackingId || "").toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((app: any) => ({
        type: "app" as const,
        id: "cases",
        appId: app.id,
        label: app.visaType || `${app.destination || "Visa"} Application`,
        sub: `${app.destination || "Visa"} · ${app.status || "In Progress"}`
      }));

    return [...tabMatches, ...appMatches];
  }, [dashboardSearch, allNavItems, visasProcessingState]);

  return (
    <header className="bg-white/85 backdrop-blur-xl border-b border-[#dccaf7]/60 shadow-[0_6px_24px_-16px_rgba(67,15,122,0.12)] h-[68px] sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button 
          type="button"
          onClick={() => setIsMobileSidebarOpen(true)}
          aria-label="Open Navigation Menu"
          className="lg:hidden p-2 rounded-full text-[#430f7a] hover:bg-[#f7f2fe] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5 stroke-[2.2]" />
        </button>
        <a href="/" className="flex items-center gap-2">
          <img src="/logo.png?v=17" alt="Abroad Zen Logo" className="h-9 sm:h-10 max-h-[44px] w-auto object-contain transition-transform duration-200 hover:scale-[1.03]" />
        </a>
      </div>

      {/* Center Quick Jump & Search Pill */}
      <div className="relative flex-1 max-w-md hidden md:block mx-6" ref={searchBoxRef}>
        <div className="relative flex items-center w-full">
          <Search className="w-4 h-4 text-[#675f80] absolute left-4 pointer-events-none" />
          <input 
            ref={searchInputRef}
            type="text" 
            placeholder="Jump to visas, vault, readiness..." 
            value={dashboardSearch}
            onFocus={() => setIsSearchFocused(true)}
            onChange={(e) => {
              setDashboardSearch(e.target.value);
              setIsSearchFocused(true);
            }}
            className="w-full pl-10 pr-16 py-2.5 bg-[#f7f2fe]/75 hover:bg-[#f7f2fe] focus:bg-white border border-[#dccaf7]/80 focus:border-[#581db5] focus:ring-4 focus:ring-[#581db5]/10 rounded-full text-xs font-semibold text-[#1b1233] placeholder-[#675f80]/75 transition-all outline-none"
          />
          <div className="absolute right-3 flex items-center gap-1.5">
            {dashboardSearch && (
              <button
                type="button"
                onClick={() => setDashboardSearch("")}
                className="p-0.5 rounded-full hover:bg-[#eee3fc] text-[#675f80] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <kbd className="text-[10px] font-mono font-bold text-[#430f7a] bg-white border border-[#dccaf7] px-2 py-0.5 rounded-full shadow-2xs pointer-events-none">⌘K</kbd>
          </div>
        </div>

        {isSearchFocused && quickResults.length > 0 && (
          <div className="absolute left-0 right-0 mt-2 bg-white/95 backdrop-blur-xl rounded-[22px] border border-[#dccaf7]/90 shadow-[0_24px_50px_-16px_rgba(67,15,122,0.22)] py-2 z-50 overflow-hidden">
            <div className="px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#675f80]">
              {dashboardSearch.trim() ? "Matching Results" : "Quick Jump"}
            </div>
            {quickResults.map((res, idx) => (
              <button
                key={`${res.type}-${res.id}-${idx}`}
                type="button"
                onClick={() => {
                  setIsSearchFocused(false);
                  setDashboardSearch("");
                  setActiveTab(res.id);
                  if (res.type === "app" && (res as any).appId) {
                    setSelectedApplicationId?.((res as any).appId);
                  } else {
                    setSelectedApplicationId?.(null);
                  }
                }}
                className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#f7f2fe] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#1b1233] block truncate">{res.label}</span>
                  <span className="text-[11px] font-medium text-[#675f80] block truncate">{res.sub}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#581db5] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <a 
          href="/find-experts" 
          className="hidden sm:inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#430f7a] via-[#581db5] to-[#6c22c3] hover:from-[#4f118c] hover:to-[#892dd8] text-white px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 shadow-[0_8px_20px_-6px_rgba(88,29,181,0.45)] hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
        >
          <Search className="w-3.5 h-3.5 text-[#00c985] stroke-[2.5]" /> Find Consultants
        </a>

        <button onClick={() => setActiveTab("consultations")} className="relative p-2.5 rounded-full bg-white hover:bg-[#f7f2fe] border border-[#dccaf7]/70 text-[#430f7a] flex items-center justify-center transition-colors cursor-pointer" aria-label="Consultations">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#00b070] ring-2 ring-white" />
        </button>

        {/* Profile Avatar & Dropdown */}
        <div className="relative" ref={profileMenuRef}>
          <div
            className="flex items-center gap-2.5 p-1 sm:p-1.5 pr-2.5 hover:bg-[#f7f2fe]/80 rounded-full cursor-pointer select-none transition-all border border-transparent hover:border-[#dccaf7]"
            onClick={() => setIsProfileOpen(prev => !prev)}
            aria-haspopup="true"
            aria-expanded={isProfileOpen}
          >
            {profilePhoto && !profilePhoto.includes("unsplash.com") ? (
              <img src={profilePhoto} alt={fullName} className="w-9 h-9 rounded-full object-cover border-2 border-[#dccaf7] shrink-0 shadow-xs" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#430f7a] via-[#581db5] to-[#6c22c3] text-white text-sm font-black flex items-center justify-center border-2 border-[#dccaf7] shrink-0 shadow-xs">
                {(userDisplayName || "U").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="hidden md:block text-left">
              <h4 className="text-xs font-extrabold text-[#1b1233] leading-tight truncate max-w-[140px]">{fullName}</h4>
              <span className="inline-flex items-center gap-1 bg-[#e2f7ee] text-[#008f5a] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#00b070]/25 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00b070]" />
                Traveller
              </span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-[#675f80] hidden sm:block transition-transform duration-200 ${isProfileOpen ? 'rotate-180 text-[#430f7a]' : ''}`} />
          </div>

          {/* Profile Dropdown Menu */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2.5 w-64 bg-white/98 backdrop-blur-xl rounded-[24px] border border-[#dccaf7] shadow-[0_24px_50px_-16px_rgba(67,15,122,0.25)] py-2 z-50 animate-fade-up">
              <div className="px-4 py-3.5 border-b border-[#f7f2fe] flex items-center gap-3">
                {profilePhoto && !profilePhoto.includes("unsplash.com") ? (
                  <img src={profilePhoto} alt={fullName} className="w-10 h-10 rounded-full object-cover border-2 border-[#dccaf7] shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#430f7a] via-[#581db5] to-[#6c22c3] text-white text-sm font-black flex items-center justify-center border-2 border-[#dccaf7] shrink-0 shadow-xs">
                    {(userDisplayName || "U").charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-black text-[#1b1233] truncate">{fullName}</h4>
                  <p className="text-[11px] text-[#675f80] truncate">{email || 'hello@abroadzen.com'}</p>
                  <span className="inline-block bg-[#e2f7ee] text-[#008f5a] text-[9.5px] font-bold px-2 py-0.5 rounded-full border border-[#00b070]/25 mt-1">Active Traveller</span>
                </div>
              </div>

              <div className="p-1.5 space-y-0.5 text-xs font-bold text-[#1b1233]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("profile");
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#f7f2fe] hover:text-[#430f7a] transition-colors text-left cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#6b34b3]" />
                  <span>My Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("scanned-documents");
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#f7f2fe] hover:text-[#430f7a] transition-colors text-left cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#6b34b3]" />
                  <span>Document Vault</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("cases");
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#f7f2fe] hover:text-[#430f7a] transition-colors text-left cursor-pointer"
                >
                  <Briefcase className="w-4 h-4 text-[#6b34b3]" />
                  <span>Visa Applications</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("profile");
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#f7f2fe] hover:text-[#430f7a] transition-colors text-left cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[#6b34b3]" />
                  <span>Settings &amp; Preferences</span>
                </button>
              </div>

              <div className="border-t border-[#f7f2fe] my-1"></div>

              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    if (handleLogout) {
                      handleLogout();
                    } else {
                      localStorage.clear();
                      window.location.href = "/";
                    }
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50/80 hover:text-rose-700 transition-colors text-left text-xs font-bold cursor-pointer group"
                >
                  <LogOut className="w-4 h-4 text-rose-500 group-hover:text-rose-700 transition-colors" />
                  <span>Log Out / Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
