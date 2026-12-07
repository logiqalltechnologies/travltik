import React, { useState, useEffect } from "react";
import { Mail, User, Phone, X, Loader2, CheckCircle2, ArrowRight } from "lucide-react";

interface ForgotEmailModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ForgotEmailModal({ isOpen, onClose }: ForgotEmailModalProps) {
    const [step, setStep] = useState<1 | 2>(1);
    const [form, setForm] = useState({ name: "", phone: "" });
    const [loading, setLoading] = useState(false);
    const [maskedEmail, setMaskedEmail] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setForm({ name: "", phone: "" });
            setMaskedEmail("");
            setError("");
            setLoading(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const res = await fetch("/api/auth/recover-email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const data = await res.json();

            if (res.ok && data.success) {
                setMaskedEmail(data.maskedEmail || "");
                setStep(2);
            } else {
                setError(data.error || data.message || "Something went wrong");
            }
        } catch (err) {
            setError("Failed to connect to server");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
            className="fixed inset-0 bg-[#1b1233]/55 flex items-center justify-center z-[10000] p-4 backdrop-blur-sm font-sans animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            aria-label="Find Your Account"
        >
            <div
                style={{ backgroundColor: "#ffffff" }}
                className="bg-white rounded-[28px] sm:rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-[#eee3fc] relative animate-fade-up ring-1 ring-slate-900/5"
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-[#f7f2fe] text-slate-500 hover:text-[#430f7a] flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>

                {step === 1 ? (
                    <>
                        <div className="w-11 h-11 rounded-2xl bg-[#f7f2fe] border border-[#dccaf7] flex items-center justify-center text-[#430f7a] mb-4">
                            <Mail className="w-5 h-5" />
                        </div>

                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight font-sora mb-1.5">
                            Find Your Account
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 mb-5 leading-relaxed">
                            Enter your registered full name and phone number to recover your email address.
                        </p>

                        <form onSubmit={handleSubmit} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-bold text-slate-900 mb-1">
                                    Full Name
                                </label>
                                <div className="relative">
                                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                                        <User className="w-4 h-4" />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        value={form.name}
                                        onChange={(e) => {
                                            setForm({ ...form, name: e.target.value });
                                            if (error) setError("");
                                        }}
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm font-medium text-slate-900 focus:border-[#6b34b3] focus:bg-white focus:ring-2 focus:ring-[#6b34b3]/15 outline-none transition"
                                        placeholder="e.g., Rahul Sharma"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-900 mb-1">
                                    Registered Phone Number
                                </label>
                                <div className="relative">
                                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                                        <Phone className="w-4 h-4" />
                                    </div>
                                    <input
                                        type="tel"
                                        required
                                        value={form.phone}
                                        onChange={(e) => {
                                            setForm({ ...form, phone: e.target.value });
                                            if (error) setError("");
                                        }}
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm font-medium text-slate-900 focus:border-[#6b34b3] focus:bg-white focus:ring-2 focus:ring-[#6b34b3]/15 outline-none transition"
                                        placeholder="e.g., +91 9876543210"
                                    />
                                </div>
                            </div>

                            {error && (
                                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 bg-gradient-to-r from-[#6b34b3] to-[#430f7a] hover:brightness-105 text-white rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md shadow-purple-900/20 disabled:opacity-50 mt-1 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Searching...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Find My Account</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="text-center py-4">
                        <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 className="w-7 h-7" />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-950 font-sora mb-2">
                            Email Sent
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 mb-5 leading-relaxed">
                            If an account matches your details, we have sent a recovery link to your registered email:
                            {maskedEmail && (
                                <span className="inline-block mt-2.5 px-3.5 py-1.5 rounded-xl bg-[#f7f2fe] border border-[#dccaf7] text-[#430f7a] font-bold font-mono text-xs sm:text-sm">
                                    {maskedEmail}
                                </span>
                            )}
                        </p>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full py-2.5 border border-[#dccaf7] rounded-xl font-bold text-xs sm:text-sm text-[#430f7a] bg-[#faf8fd] hover:bg-[#f7f2fe] transition cursor-pointer"
                        >
                            Back to Login
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
