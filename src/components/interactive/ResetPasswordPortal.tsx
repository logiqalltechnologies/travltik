import { useState, useEffect } from "react";
import { ArrowLeft, Eye, EyeOff, CheckCircle, Lock, Loader2 } from "lucide-react";

export function ResetPasswordPortal() {
    const [token, setToken] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    // Retrieve token from URL search query on mount
    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const t = params.get("token");
            if (t) {
                setToken(t);
            } else {
                setError("Invalid or missing password reset token in URL.");
            }
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!token) {
            setError("Password reset token is missing.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, password })
            });
            const data = await res.json();
            if (res.ok) {
                setSuccess(true);
            } else {
                setError(data.message || "Failed to reset password.");
            }
        } catch (err) {
            setError("Server connection error. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative z-10 min-h-screen w-full flex flex-col items-center justify-center px-3.5 py-2.5 sm:py-4 az-auth-crisp">
            <div className="w-full max-w-[420px]">
                {/* Top Back Button & Escrow Pill */}
                <div className="w-full flex items-center justify-between mb-2 px-0.5 gap-2">
                    <a href="/login" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-900 bg-white hover:bg-slate-50 transition-colors px-3 py-1 rounded-full border border-slate-200 shadow-sm shrink-0">
                        <ArrowLeft className="w-3.5 h-3.5 text-[#430f7a]" /> <span>Back to Login</span>
                    </a>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#430f7a] text-[11px] font-semibold border border-[#dccaf7] shadow-sm shrink-0 whitespace-nowrap">
                        <span className="w-2 h-2 rounded-full bg-[#00b070] shadow-[0_0_0_2px_rgba(0,176,112,0.18)]"></span> Escrow Secured
                    </span>
                </div>

                {/* Solid Crisp White Card */}
                <div style={{ backgroundColor: '#ffffff' }} className="w-full bg-white border border-slate-200 rounded-2xl sm:rounded-3xl px-5 py-4 sm:px-6 sm:py-5 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] text-center space-y-3">
                    {/* Centered Logo */}
                    <div className="flex justify-center">
                        <a href="/" className="inline-block">
                            <img src="/logo.png?v=24" alt="Abroad Zen Logo" className="h-7 w-auto max-h-[30px] object-contain mx-auto" />
                        </a>
                    </div>

                    {success ? (
                        <div className="space-y-4">
                            <div className="w-14 h-14 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto">
                                <CheckCircle className="w-7 h-7 text-emerald-600" />
                            </div>
                            <h2 className="text-[19px] leading-6 font-bold text-slate-950">Password Reset Complete</h2>
                            <p className="text-slate-600 text-[13px] font-medium leading-relaxed">
                                Your password has been updated. You can now sign in with your new credentials.
                            </p>
                            <a href="/login" className="w-full h-10 bg-slate-950 hover:bg-slate-800 text-white rounded-xl font-semibold transition-all shadow-sm text-sm flex items-center justify-center cursor-pointer">
                                Log In Now
                            </a>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
                            <div className="text-center space-y-1">
                                <h1 className="text-[19px] sm:text-[21px] leading-6 font-bold text-slate-950 tracking-[-0.02em]">
                                    Create New Password
                                </h1>
                                <p className="text-slate-600 text-[13px] font-medium leading-5">
                                    Set a secure new password for your AbroadZen account.
                                </p>
                            </div>

                            <div className={`space-y-2.5 border-l-4 pl-3 transition-all duration-300 ${
                                !password && !confirmPassword ? 'border-slate-200' :
                                password === confirmPassword ? 'border-emerald-500 py-0.5' : 'border-rose-500 py-0.5'
                            }`}>
                                <div className="flex justify-between items-center">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">New Credentials</span>
                                    {password && confirmPassword && (
                                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                            password === confirmPassword ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                        }`}>
                                            {password === confirmPassword ? 'Passwords Match' : 'Passwords Do Not Match'}
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[12px] font-semibold text-slate-900 block">New Password</label>
                                    <div className="relative">
                                        <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            required
                                            placeholder="Enter new password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full h-[38px] py-2 pl-10 pr-10 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 font-medium transition-all text-sm text-slate-950 placeholder:text-slate-400"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer p-1"
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[12px] font-semibold text-slate-900 block">Confirm New Password</label>
                                    <div className="relative">
                                        <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type={showConfirmPassword ? "text" : "password"}
                                            required
                                            placeholder="Confirm new password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            className="w-full h-[38px] py-2 pl-10 pr-10 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 font-medium transition-all text-sm text-slate-950 placeholder:text-slate-400"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer p-1"
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div className="px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold text-center leading-relaxed">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading || !!error}
                                className="w-full h-[38px] py-2 bg-slate-950 hover:bg-slate-800 disabled:bg-slate-800 disabled:text-white text-white font-semibold text-sm rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                                <span>{loading ? "Resetting password..." : "Confirm Password Reset"}</span>
                            </button>
                        </form>
                    )}
                </div>

                {/* Sub-Card Trust Guarantees */}
                <div className="mt-2.5 flex items-center justify-center gap-3 text-[11px] font-medium text-white/95 flex-wrap">
                    <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> 100% Milestone Escrow
                    </span>
                    <span className="hidden sm:inline text-white/60">•</span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Encrypted Recovery
                    </span>
                    <span className="hidden sm:inline text-white/60">•</span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> 256-Bit SSL
                    </span>
                </div>
            </div>
        </div>
    );
}
