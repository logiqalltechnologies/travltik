import React, { useState, useEffect } from "react";
import { Mail, User, Phone, X, Loader2, CheckCircle2, ArrowRight } from "lucide-react";
import { CountryCodeSelect } from "../common/CountryCodeSelect";

interface ForgotEmailModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ForgotEmailModal({ isOpen, onClose }: ForgotEmailModalProps) {
    const [step, setStep] = useState<1 | 2>(1);
    const [countryCode, setCountryCode] = useState("+91");
    const [form, setForm] = useState({ name: "", phone: "" });
    const [loading, setLoading] = useState(false);
    const [maskedEmail, setMaskedEmail] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setCountryCode("+91");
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
                body: JSON.stringify({
                    name: form.name,
                    countryCode,
                    phone: form.phone,
                }),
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
                className="bg-white rounded-3xl p-5 sm:p-6 max-w-[360px] w-full shadow-2xl border border-[#eee3fc] relative animate-fade-up ring-1 ring-slate-900/5"
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X className="w-3.5 h-3.5" />
                </button>

                {step === 1 ? (
                    <>
                        <div className="w-9 h-9 rounded-xl bg-[#f7f2fe] border border-[#dccaf7] flex items-center justify-center text-[#430f7a] mb-3">
                            <Mail className="w-4 h-4" />
                        </div>

                        <h2 className="text-lg font-extrabold text-slate-950 tracking-tight font-sora mb-1">
                            Find Your Account
                        </h2>
                        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                            Enter your registered name and phone number to recover your email.
                        </p>

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-900 mb-1">
                                    Full Name
                                </label>
                                <div className="relative">
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                                        <User className="w-3.5 h-3.5" />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        value={form.name}
                                        onChange={(e) => {
                                            setForm({ ...form, name: e.target.value });
                                            if (error) setError("");
                                        }}
                                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-900 focus:border-[#6b34b3] focus:bg-white focus:ring-2 focus:ring-[#6b34b3]/15 outline-none transition"
                                        placeholder="e.g., Rahul Sharma"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-900 mb-1">
                                    Registered Phone Number
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <CountryCodeSelect
                                        value={countryCode}
                                        onChange={(code) => setCountryCode(code)}
                                        size="sm"
                                        className="w-[114px] shrink-0"
                                    />
                                    <div className="relative flex-1 min-w-0">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                                            <Phone className="w-3.5 h-3.5" />
                                        </div>
                                        <input
                                            type="tel"
                                            required
                                            value={form.phone}
                                            onChange={(e) => {
                                                setForm({ ...form, phone: e.target.value });
                                                if (error) setError("");
                                            }}
                                            className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-900 focus:border-[#6b34b3] focus:bg-white focus:ring-2 focus:ring-[#6b34b3]/15 outline-none transition"
                                            placeholder="9876543210"
                                        />
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-semibold">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-2.5 bg-slate-950 hover:bg-slate-900 text-white rounded-xl font-bold text-xs transition-all shadow-md disabled:opacity-50 mt-1 flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99]"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Searching...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Find My Account</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </>
                                )}
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="text-center py-2">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <h2 className="text-lg font-extrabold text-slate-950 font-sora mb-1.5">
                            Email Sent
                        </h2>
                        {maskedEmail ? (
                            <div className="mb-4">
                                <p className="text-xs text-slate-500 leading-relaxed">
                                    We sent a recovery link to your registered email:
                                </p>
                                <div className="inline-block mt-2.5 px-3.5 py-1.5 rounded-xl bg-[#f7f2fe] border border-[#dccaf7] text-[#430f7a] font-bold font-mono text-xs tracking-wide">
                                    {maskedEmail}
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                                If an account matches those details, a recovery link has been sent to your registered email.
                            </p>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full py-2.5 bg-slate-950 hover:bg-slate-900 text-white rounded-xl font-bold text-xs transition cursor-pointer"
                        >
                            Back to Login
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
