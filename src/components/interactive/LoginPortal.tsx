import React, { useState, useRef } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, Loader2, X, Tag } from "lucide-react";
import { useAuth, AuthProvider } from "../providers/auth-provider";
import { TurnstileWidget } from "../common/TurnstileWidget";

function LoginPortalContent() {
    const { signIn, signInWithGoogle } = useAuth();
    const emailInputRef = useRef<HTMLInputElement>(null);
    const passwordInputRef = useRef<HTMLInputElement>(null);

    const triggerInputShake = (ref: React.RefObject<HTMLInputElement | null>) => {
        if (!ref.current) return;
        ref.current.classList.remove("input-success");
        ref.current.classList.add("input-error");
        setTimeout(() => ref.current?.classList.remove("input-error"), 400);
    };
    const [loginStep, setLoginStep] = useState<0 | 1>(0); // 0 = Email, 1 = Password
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPwd, setShowPwd] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [googleLoadingText, setGoogleLoadingText] = useState("");
    const [turnstileToken, setTurnstileToken] = useState("");
    const [referralCode, setReferralCode] = useState("");
    const [showReferralInput, setShowReferralInput] = useState(false);

    const getRedirectDestination = (userType?: string): string => {
        if (typeof window === "undefined") return "/traveller/dashboard";
        const params = new URLSearchParams(window.location.search);
        const redirectParam = params.get("redirect");
        if (
            redirectParam && 
            redirectParam.startsWith("/") && 
            !redirectParam.startsWith("//") && 
            redirectParam !== "/" && 
            redirectParam !== "/login" &&
            !redirectParam.startsWith("/login?")
        ) {
            return redirectParam;
        }
        if (userType === "expert") return "/service-provider/dashboard";
        return "/traveller/dashboard";
    };

    // Fast check: If already logged in, redirect immediately without waiting or buffering
    React.useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const ref = params.get("ref") || params.get("referral") || params.get("invite");
            if (ref) {
                setReferralCode(ref.toUpperCase().trim());
                setShowReferralInput(true);
            }

            const redirectParam = params.get("redirect");
            if (redirectParam) {
                // If user came with a redirect parameter (e.g. from /add-business), verify real backend session
                fetch('/api/auth/me')
                    .then((r) => r.json())
                    .then((data) => {
                        if (data?.user) {
                            window.location.href = getRedirectDestination(data.user.type);
                        } else {
                            try { localStorage.removeItem("travltik_user"); } catch (e) {}
                        }
                    })
                    .catch(() => {
                        try { localStorage.removeItem("travltik_user"); } catch (e) {}
                    });
                return;
            }

            const userStr = localStorage.getItem("travltik_user");
            if (userStr && userStr !== "null") {
                try {
                    const parsed = JSON.parse(userStr);
                    if (parsed && (parsed.email || parsed.uid)) {
                        window.location.href = getRedirectDestination(parsed.type);
                    }
                } catch (e) {}
            }
        }
    }, []);

    const formatAuthError = (errMessage?: string) => {
        if (!errMessage) return "";
        const msg = String(errMessage).toLowerCase();
        if (
            msg.includes("popup-closed") || 
            msg.includes("closed-by-user") || 
            msg.includes("cancelled-popup-request") || 
            msg.includes("user-cancelled") ||
            msg.includes("cancelled") ||
            msg.includes("canceled")
        ) {
            return "";
        }
        if (msg.includes("internal-error") || msg.includes("internal error")) {
            return "Google sign-in timed out. Please try again or sign in with your email.";
        }
        if (msg.includes("network-request-failed") || msg.includes("timed_out") || msg.includes("err_timed_out") || msg.includes("timeout")) {
            return "Connection timed out. Please check your internet connection or use email login.";
        }
        if (msg.includes("auth/invalid-credential") || msg.includes("auth/wrong-password") || msg.includes("auth/user-not-found")) {
            return "Invalid email address or password.";
        }
        if (msg.includes("auth/email-already-in-use")) {
            return "An account with this email already exists.";
        }
        if (msg.includes("auth/weak-password")) {
            return "Password should be at least 6 characters long.";
        }
        if (msg.includes("unauthorized-domain")) {
            return "Google Sign-In is not authorized for this domain. Please contact support.";
        }
        if (msg.includes("popup-blocked")) {
            return "Popup blocked by browser. Please allow popups for this site and try again.";
        }
        const clean = String(errMessage)
            .replace(/^Firebase:\s*Error\s*\(auth\//i, '')
            .replace(/\)\.$/, '')
            .replace(/-/g, ' ')
            .trim();
        if (clean.toLowerCase() === 'internal error') {
            return "Google sign-in timed out. Please try again or sign in with your email.";
        }
        return clean;
    };

    const handleGoogleLogin = async () => {
        setError("");
        setGoogleLoading(true);
        setGoogleLoadingText("Connecting to Google...");
        try {
            const targetDestination = getRedirectDestination();
            if (typeof window !== "undefined") {
                sessionStorage.setItem("google_auth_return", targetDestination);
            }
            const res = await Promise.race([
                signInWithGoogle('seeker', 'login', turnstileToken),
                new Promise((_, reject) => setTimeout(() => reject(new Error("Google sign-in timed out. Please try again.")), 120000))
            ]) as any;

            if (res?.status === 'redirecting') {
                setGoogleLoadingText("Redirecting to Google...");
                return;
            }

            setGoogleLoadingText("Authenticated! Redirecting...");
            if (res?.redirect) {
                window.location.href = res.redirect;
                return;
            }
            window.location.href = getRedirectDestination(res?.user?.type);
        } catch (e: any) {
            const rawMsg = String(e?.message || e?.code || "");
            if (rawMsg.toLowerCase().includes("cancelled") || rawMsg.toLowerCase().includes("closed-by-user") || rawMsg.toLowerCase().includes("popup-closed")) {
                setError("");
                return;
            }
            const cleanErr = formatAuthError(rawMsg);
            if (cleanErr && cleanErr.toLowerCase() !== "internal error") {
                setError(cleanErr);
            } else {
                setError("Google sign-in could not complete. Please try again or sign in with your email.");
            }
        } finally {
            setGoogleLoading(false);
        }
    };

    const handleNextStep = (e: React.FormEvent) => {
        e.preventDefault();
        if (!email || !/\S+@\S+\.\S+/.test(email)) {
            setError("Please enter a valid email address.");
            triggerInputShake(emailInputRef);
            return;
        }
        emailInputRef.current?.classList.add("input-success");
        setError("");
        setLoginStep(1);
    };

    const handleEmailLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!password) {
            setError("Please enter your password.");
            triggerInputShake(passwordInputRef);
            return;
        }
        setError("");
        setLoading(true);
        try {
            await signIn(email, password, turnstileToken, referralCode);
            const userStr = typeof window !== "undefined" ? (localStorage.getItem("travltik_user")) : null;
            let resolvedType: string | undefined;
            if (userStr) {
                try {
                    const userObj = JSON.parse(userStr);
                    resolvedType = userObj.type;
                } catch (e) {}
            }
            window.location.href = getRedirectDestination(resolvedType);
        } catch (err: any) {
            const cleanErr = formatAuthError(err?.message || err?.code);
            setError(cleanErr || err?.message || "Invalid email or password.");
            triggerInputShake(passwordInputRef);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-slate-900/50 backdrop-blur-md overflow-y-auto font-sans">
            <div className="min-h-full flex flex-col items-center justify-center p-3 sm:p-6 py-4 sm:py-8">
            
                {/* Top Back & Logo Header */}
                <div className="w-full max-w-md flex items-center justify-between mb-3 px-1 shrink-0 gap-2">
                    <a 
                        href="/" 
                        className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 bg-white hover:bg-slate-50 transition-all px-4 py-2 rounded-full border border-slate-200 shadow-sm shrink-0 hover:-translate-x-0.5"
                    >
                        <ArrowLeft className="w-4 h-4 text-emerald-600" /> 
                        <span><span className="hidden sm:inline">Back to </span>Home</span>
                    </a>

                    <div className="flex items-center gap-3 shrink-0">
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#430f7a] text-xs font-bold border border-slate-200 shadow-xs">
                            <span className="w-2 h-2 rounded-full bg-[#00b070]"></span> Escrow Secured
                        </span>
                        <a href="/" className="shrink-0 flex items-center">
                            <img src="/logo.png?v=17" alt="Abroad Zen" className="h-7 sm:h-8 w-auto object-contain" />
                        </a>
                    </div>
                </div>

                {/* Main Clean Solid White Login Box */}
                <div 
                    style={{ backgroundColor: '#ffffff' }}
                    className="bg-white rounded-[32px] sm:rounded-[36px] p-6 sm:p-8 max-w-md w-[95vw] sm:w-full shadow-2xl border border-slate-200/90 space-y-4 sm:space-y-5 text-slate-900 relative animate-fade-up overflow-hidden ring-1 ring-slate-900/5"
                >
                    
                    {/* Google Connecting Overlay */}
                    {googleLoading && (
                        <div className="absolute inset-0 z-50 bg-white/98 backdrop-blur-md rounded-[32px] sm:rounded-[36px] flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200 space-y-4">
                            <div className="relative flex items-center justify-center">
                                <div className="w-16 h-16 rounded-full border-4 border-slate-100 border-t-blue-600 animate-spin" />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <svg className="w-7 h-7" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                    </svg>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                                    {googleLoadingText || "Connecting to Google..."}
                                </h3>
                                <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                                    Securely authenticating with Google account. Please wait a moment...
                                </p>
                            </div>
                            <div className="w-44 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 rounded-full animate-pulse w-full" />
                            </div>
                        </div>
                    )}

                    {/* Logo Centered with Subtle Glow */}
                    <div className="flex justify-center pt-1">
                        <img src="/logo.png?v=17" alt="Abroad Zen Logo" className="h-9 sm:h-10 w-auto max-h-[44px] object-contain mx-auto" />
                    </div>

                    {/* Title */}
                    <div className="text-center space-y-1.5">
                        <h1 className="text-lg sm:text-xl font-extrabold text-slate-950 tracking-tight font-sora max-w-[300px] sm:max-w-xs mx-auto">
                            Sign in to get started with Abroad Zen
                        </h1>
                        {/* Step indicator dots */}
                        <div className="flex items-center justify-center gap-1.5 pt-0.5">
                            <span className={`h-1.5 rounded-full transition-all duration-300 ${loginStep === 0 ? "w-8 bg-slate-950" : "w-2 bg-slate-200"}`} />
                            <span className={`h-1.5 rounded-full transition-all duration-300 ${loginStep === 1 ? "w-8 bg-slate-950" : "w-2 bg-slate-200"}`} />
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold animate-in fade-in">
                            <span className="flex-1 text-center">{error}</span>
                            <button
                                type="button"
                                onClick={() => setError("")}
                                className="p-1 hover:bg-red-100 rounded-md text-red-400 hover:text-red-700 transition-colors cursor-pointer shrink-0"
                                title="Dismiss"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}

                    {/* Step 0: Email Input */}
                    {loginStep === 0 ? (
                        <form onSubmit={handleNextStep} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-bold text-slate-900 mb-1">
                                    Email address
                                </label>
                                <div className="relative">
                                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                                        <Mail className="w-4 h-4" />
                                    </div>
                                    <input
                                        ref={emailInputRef}
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            if (error) setError("");
                                            emailInputRef.current?.classList.remove("input-error");
                                        }}
                                        onBlur={() => {
                                            if (email && /\S+@\S+\.\S+/.test(email)) {
                                                emailInputRef.current?.classList.add("input-success");
                                            } else if (email) {
                                                triggerInputShake(emailInputRef);
                                            }
                                        }}
                                        placeholder="john@example.com"
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-slate-950 hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl text-xs sm:text-sm transition-all cursor-pointer shadow-md active:scale-[0.99] flex items-center justify-center gap-2 group"
                            >
                                <span>Continue</span>
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>

                            <div className="text-center pt-0.5">
                                <a
                                    href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
                                    className="text-xs font-semibold text-slate-500 hover:text-emerald-700 hover:underline"
                                >
                                    Forgot password?
                                </a>
                            </div>
                        </form>
                    ) : (
                        /* Step 1: Password Input */
                        <form onSubmit={handleEmailLogin} className="space-y-3.5">
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-bold text-slate-900 truncate max-w-[200px]">
                                        Password ({email})
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setLoginStep(0)}
                                        className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                                    >
                                        Change email
                                    </button>
                                </div>
                                <div className="relative">
                                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                                        <Lock className="w-4 h-4" />
                                    </div>
                                    <input
                                        ref={passwordInputRef}
                                        type={showPwd ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            if (error) setError("");
                                            passwordInputRef.current?.classList.remove("input-error");
                                        }}
                                        placeholder="Enter your password"
                                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPwd(!showPwd)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <div className="flex justify-end pt-1">
                                    <a
                                        href={`/forgot-password?email=${encodeURIComponent(email)}`}
                                        className="text-xs font-semibold text-slate-500 hover:text-black hover:underline cursor-pointer"
                                    >
                                        Forgot password?
                                    </a>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-slate-950 hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl text-xs sm:text-sm transition-all cursor-pointer shadow-md active:scale-[0.99] flex items-center justify-center gap-2 group"
                            >
                                <span>{loading ? "Signing in..." : "Sign in"}</span>
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>

                            <div className="text-center pt-0.5">
                                <a
                                    href={`/forgot-password?email=${encodeURIComponent(email)}`}
                                    className="text-xs font-bold text-[#00a896] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <span>Reset password with OTP</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </a>
                            </div>
                        </form>
                    )}

                    {/* Divider */}
                    <div className="flex items-center gap-3 my-1.5">
                        <div className="flex-1 h-px bg-slate-200" />
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            — OR —
                        </span>
                        <div className="flex-1 h-px bg-slate-200" />
                    </div>

                    {/* Google SSO Button */}
                    <button
                        type="button"
                        onClick={handleGoogleLogin}
                        onMouseEnter={() => import("../../lib/firebase").then(m => m.preloadFirebase?.()).catch(() => {})}
                        onTouchStart={() => import("../../lib/firebase").then(m => m.preloadFirebase?.()).catch(() => {})}
                        onFocus={() => import("../../lib/firebase").then(m => m.preloadFirebase?.()).catch(() => {})}
                        disabled={googleLoading}
                        className={`w-full bg-white hover:bg-slate-50 text-slate-800 font-bold py-3 px-4 rounded-xl border border-slate-200 transition-all flex items-center justify-center gap-3 cursor-pointer shadow-xs hover:shadow-sm active:scale-[0.99] text-xs sm:text-sm ${
                            googleLoading ? "opacity-90 cursor-wait pointer-events-none" : ""
                        }`}
                    >
                        {googleLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-blue-600 shrink-0" />
                        ) : (
                            <svg className="w-5 h-5 shrink-0" width="20" height="20" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                            </svg>
                        )}
                        <span className={googleLoading ? "text-blue-700 font-extrabold animate-pulse" : ""}>
                            {googleLoading ? (googleLoadingText || "Connecting to Google...") : "Continue with Google"}
                        </span>
                    </button>

                    {/* Bottom Registration Links */}
                    <div className="pt-1 text-center space-y-2">
                        {/* Referral Code Field for Service Providers / Partners */}
                        <div className="pt-0.5">
                            {!showReferralInput && !referralCode ? (
                                <button
                                    type="button"
                                    onClick={() => setShowReferralInput(true)}
                                    className="text-[11px] font-semibold text-slate-500 hover:text-black inline-flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                    <Tag className="w-3 h-3 text-slate-400" />
                                    <span>Have a Channel Partner or Referral Code?</span>
                                </button>
                            ) : (
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 text-left space-y-1.5 animate-in fade-in duration-150">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                                            <Tag className="w-3 h-3 text-purple-700" />
                                            <span>Referral / Invite Code</span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setReferralCode("");
                                                setShowReferralInput(false);
                                            }}
                                            className="text-[10px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                                        >
                                            Hide
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={referralCode}
                                            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                                            placeholder="e.g. CP-USA-001"
                                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold tracking-wider uppercase focus:outline-none focus:ring-1 focus:ring-black"
                                        />
                                        {referralCode && (
                                            <button
                                                type="button"
                                                onClick={() => setReferralCode("")}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-slate-400">
                                        Code will automatically apply when registering as a Service Provider.
                                    </p>
                                </div>
                            )}
                        </div>

                        <p className="text-xs font-medium text-slate-500">
                            Don't have an account yet?
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            <a
                                href={`/signup/traveller${referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ''}`}
                                className="bg-[#00A86B] hover:bg-[#00925c] text-white font-bold py-2.5 px-2 rounded-xl text-xs transition-all shadow-xs flex items-center justify-center text-center cursor-pointer"
                            >
                                Register as Traveller
                            </a>
                            <a
                                href={`/signup/service-provider${referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ''}`}
                                className="bg-white hover:bg-slate-50 text-slate-900 font-bold py-2.5 px-2 rounded-xl text-xs border border-slate-200 transition-all shadow-2xs flex items-center justify-center text-center cursor-pointer"
                            >
                                Service Provider
                            </a>
                        </div>
                    </div>

                </div>

                {/* Sub-Modal Trust Guarantees */}
                <div className="mt-4 flex items-center justify-center gap-4 text-[11px] font-semibold text-white/90 flex-wrap drop-shadow-sm">
                    <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> 100% Milestone Escrow Protected
                    </span>
                    <span className="hidden sm:inline text-white/50">•</span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Verified RCIC &amp; MARA Consultants
                    </span>
                    <span className="hidden sm:inline text-white/50">•</span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> 256-Bit SSL Encrypted
                    </span>
                </div>

            </div>

        </div>
    );
}

export function LoginPortal() {
    return (
        <AuthProvider>
            <LoginPortalContent />
        </AuthProvider>
    );
}
