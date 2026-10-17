'use client'

import { Coffee, Wallet, Smartphone, Bitcoin, Heart, ArrowRight, Loader2, CheckCircle2, XCircle } from "lucide-react"
import { useState, useEffect } from "react"

export function DonationBanner() {
    const [showMpesa, setShowMpesa] = useState(false);
    const [phone, setPhone] = useState("");
    const [amount, setAmount] = useState("500");
    const [status, setStatus] = useState<'idle' | 'loading' | 'polling' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState("");
    const [checkoutRequestId, setCheckoutRequestId] = useState<string | null>(null);

    const trackIntent = (channel: string) => {
        fetch('/api/payment-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ channel })
        }).catch(() => { });
    };

    // Polling logic
    useEffect(() => {
        let interval: NodeJS.Timeout;

        if (status === 'polling' && checkoutRequestId) {
            interval = setInterval(async () => {
                try {
                    const res = await fetch(`/api/mpesa/status?checkoutRequestId=${checkoutRequestId}`);
                    const data = await res.json();

                    if (res.ok && data.status) {
                        if (data.status === 'SUCCESS') {
                            setStatus('success');
                            setMessage(data.message || "Payment received successfully! Thank you.");
                            clearInterval(interval);

                            // Auto close after looking at success screen
                            setTimeout(() => {
                                setShowMpesa(false);
                                setStatus('idle');
                                setPhone("");
                                setCheckoutRequestId(null);
                            }, 10000);
                        } else if (data.status === 'FAILED') {
                            setStatus('error');
                            setMessage(data.message || "Payment was cancelled or failed.");
                            clearInterval(interval);
                        }
                        // If PENDING, do nothing, keep polling
                    }
                } catch (error) {
                    console.error("Error polling payment status:", error);
                }
            }, 3000); // Poll every 3 seconds
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [status, checkoutRequestId]);

    const handleMpesaSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!phone || phone.length < 9) {
            setStatus('error');
            setMessage("Please enter a valid phone number");
            return;
        }

        setStatus('loading');
        setMessage("Initiating Secure STK Push...");

        try {
            const res = await fetch('/api/mpesa/stkpush', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, amount })
            });

            const data = await res.json();

            if (res.ok && (data.ResponseCode === "0" || data.success)) {
                // If it succeeded, start polling for the callback!
                if (data.CheckoutRequestID) {
                    setCheckoutRequestId(data.CheckoutRequestID);
                    setStatus('polling');
                    setMessage("Push sent! Please enter your M-Pesa PIN on your phone...");
                } else {
                    // Fallback if no checkout ID somehow
                    setStatus('success');
                    setMessage("STK Push sent! Please check your phone.");
                }
            } else {
                setStatus('error');
                setMessage(data.error || data.errorMessage || "Transaction failed. Please try again.");
            }
        } catch (error) {
            setStatus('error');
            setMessage("Network error. Could not reach payment gateway.");
        }
    };

    return (
        <div className="my-16 relative group">
            {/* Glow Effect */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-[var(--cyan)] to-[var(--green)] rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>

            <div className="relative glass p-8 border border-[rgba(0,245,255,0.2)] bg-[rgba(0,10,20,0.8)] shadow-2xl rounded-xl">
                <div className="flex flex-col md:flex-row items-center justify-between gap-8">

                    {/* Left Side: Message */}
                    <div className="flex-1 space-y-4 text-center md:text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[rgba(0,255,65,0.1)] border border-[var(--green)]">
                            <span className="w-2 h-2 rounded-full bg-[var(--green)] animate-pulse shadow-[0_0_8px_var(--green)]" />
                            <span className="mono text-[10px] text-[var(--green)] font-bold uppercase tracking-widest">Support the Mission</span>
                        </div>

                        <h3 className="text-2xl font-black mono text-white uppercase tracking-tight flex items-center justify-center md:justify-start gap-3">
                            Fuel the Research <Heart className="text-[var(--red)] animate-pulse" size={24} />
                        </h3>

                        <p className="text-[rgba(255,255,255,0.7)] text-sm leading-relaxed max-w-lg">
                            If you found this writeup helpful, consider supporting the creation of more technical content, vulnerability research, and deep-dive analysis.
                        </p>
                    </div>

                    {/* Right Side: Payment Methods */}
                    <div className="w-full md:w-auto relative">

                        {/* The Grid of Options */}
                        <div className={`grid grid-cols-2 gap-3 transition-all duration-500 ${showMpesa ? 'opacity-0 pointer-events-none scale-95 absolute inset-0' : 'opacity-100 scale-100 relative'}`}>
                            {/* Buy Me A Coffee */}
                            <a
                                href="https://buymeacoffee.com/7r00t"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => trackIntent('BMAC')}
                                className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[rgba(255,129,63,0.1)] border border-[rgba(255,129,63,0.3)] hover:bg-[rgba(255,129,63,0.2)] hover:-translate-y-1 transition-all duration-300 group/btn"
                            >
                                <Coffee className="text-[#FF813F] group-hover/btn:scale-110 transition-transform" size={24} />
                                <span className="mono text-[10px] font-bold text-white uppercase tracking-wider text-center">Coffee</span>
                            </a>

                            {/* PayPal */}
                            <a
                                href="https://paypal.me/adonijahsingoei"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => trackIntent('PAYPAL')}
                                className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[rgba(0,112,186,0.1)] border border-[rgba(0,112,186,0.3)] hover:bg-[rgba(0,112,186,0.2)] hover:-translate-y-1 transition-all duration-300 group/btn"
                            >
                                <Wallet className="text-[#0070BA] group-hover/btn:scale-110 transition-transform" size={24} />
                                <span className="mono text-[10px] font-bold text-white uppercase tracking-wider text-center">PayPal</span>
                            </a>

                            {/* M-Pesa Interactive Trigger */}
                            <button
                                onClick={() => setShowMpesa(true)}
                                className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[rgba(82,176,67,0.1)] border border-[rgba(82,176,67,0.3)] hover:bg-[rgba(82,176,67,0.2)] hover:-translate-y-1 transition-all duration-300 group/mpesa"
                            >
                                <Smartphone className="text-[#52B043] group-hover/mpesa:scale-110 transition-transform" size={24} />
                                <span className="mono text-[10px] font-bold text-white uppercase tracking-wider text-center">M-Pesa</span>
                            </button>

                            {/* Crypto */}
                            <div
                                onClick={() => trackIntent('CRYPTO')}
                                className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[rgba(247,147,26,0.1)] border border-[rgba(247,147,26,0.3)] hover:bg-[rgba(247,147,26,0.2)] transition-all duration-300 group/crypto relative overflow-hidden cursor-help"
                            >
                                <Bitcoin className="text-[#F7931A] group-hover/crypto:scale-110 transition-transform" size={24} />
                                <span className="mono text-[10px] font-bold text-white uppercase tracking-wider text-center">Crypto</span>

                                {/* Hover Reveal for Wallet Address */}
                                <div className="absolute inset-0 bg-[#F7931A] flex flex-col items-center justify-center translate-y-full group-hover/crypto:translate-y-0 transition-transform duration-300">
                                    <span className="mono text-[8px] font-black text-black text-center px-1">BTC ADDRESS<br />bc1q...</span>
                                </div>
                            </div>
                        </div>

                        {/* M-Pesa Direct Input Modal/Overlay */}
                        <div className={`transition-all duration-500 w-full min-w-[240px] bg-[rgba(82,176,67,0.05)] border border-[#52B043] rounded-xl p-5 shadow-[0_0_20px_rgba(82,176,67,0.1)] ${showMpesa ? 'opacity-100 scale-100 relative' : 'opacity-0 pointer-events-none scale-95 absolute inset-0'}`}>

                            <button
                                onClick={() => {
                                    setShowMpesa(false);
                                    setStatus('idle');
                                    setCheckoutRequestId(null);
                                }}
                                className="absolute top-3 right-3 text-[var(--text-muted)] hover:text-white transition-colors"
                            >
                                ✕
                            </button>

                            <div className="flex flex-col items-center mb-4">
                                <Smartphone className="text-[#52B043] mb-2" size={28} />
                                <h4 className="mono text-sm font-bold text-white uppercase tracking-wider">M-Pesa STK Push</h4>
                            </div>

                            <form onSubmit={handleMpesaSubmit} className="space-y-3">
                                <div>
                                    <label className="mono text-[9px] text-[#52B043] uppercase font-bold tracking-widest mb-1 block">Amount (KES)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        disabled={status === 'loading' || status === 'polling' || status === 'success'}
                                        className="w-full bg-[rgba(0,0,0,0.4)] border border-[rgba(82,176,67,0.3)] rounded px-3 py-2 text-white mono text-sm focus:border-[#52B043] focus:outline-none transition-colors disabled:opacity-50"
                                    />
                                </div>
                                <div>
                                    <label className="mono text-[9px] text-[#52B043] uppercase font-bold tracking-widest mb-1 block">Phone Number</label>
                                    <input
                                        type="tel"
                                        placeholder="07XX XXX XXX"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        disabled={status === 'loading' || status === 'polling' || status === 'success'}
                                        autoFocus={showMpesa}
                                        className="w-full bg-[rgba(0,0,0,0.4)] border border-[rgba(82,176,67,0.3)] rounded px-3 py-2 text-white mono text-sm focus:border-[#52B043] focus:outline-none transition-colors disabled:opacity-50"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={status === 'loading' || status === 'polling' || status === 'success'}
                                    className={`w-full mt-2 py-2.5 mono text-[10px] font-black uppercase tracking-widest rounded transition-colors flex items-center justify-center gap-2 ${status === 'success' ? 'bg-[#52B043] text-black cursor-default' :
                                        'bg-[#52B043] text-black hover:bg-[#439636] disabled:opacity-50'
                                        }`}
                                >
                                    {status === 'loading' ? <><Loader2 size={14} className="animate-spin" /> Processing...</> :
                                        status === 'polling' ? <><Loader2 size={14} className="animate-spin" /> Waiting for PIN...</> :
                                            status === 'success' ? <><CheckCircle2 size={14} /> Completed</> :
                                                'Send STK Push →'}
                                </button>

                                {status !== 'idle' && (
                                    <div className={`mt-3 flex items-start gap-2 text-[10px] mono p-2 rounded border border-transparent transition-all duration-500 ${status === 'success' ? 'bg-[rgba(82,176,67,0.1)] text-[#52B043] border-[#52B043]' :
                                        status === 'error' ? 'bg-[rgba(255,64,64,0.1)] text-[var(--red)] border-[var(--red)]' :
                                            status === 'polling' ? 'bg-[rgba(0,245,255,0.05)] text-[var(--cyan)] border-[var(--cyan)] shadow-[0_0_10px_rgba(0,245,255,0.1)]' :
                                                'bg-[rgba(255,255,255,0.05)] text-[var(--text-muted)]'
                                        }`}>
                                        {status === 'success' && <CheckCircle2 size={12} className="shrink-0 mt-0.5" />}
                                        {status === 'error' && <XCircle size={12} className="shrink-0 mt-0.5" />}
                                        {status === 'loading' && <Loader2 size={12} className="shrink-0 mt-0.5 animate-spin text-[var(--text-muted)]" />}
                                        {status === 'polling' && <Loader2 size={12} className="shrink-0 mt-0.5 animate-spin text-[var(--cyan)]" />}
                                        <span className="leading-tight">{message}</span>
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>
                </div>

                {/* Bottom decorative bar */}
                <div className="mt-8 pt-4 border-t border-[rgba(255,255,255,0.05)] flex items-center justify-between opacity-50">
                    <div className="flex items-center gap-2 mono text-[8px] text-[var(--cyan)] uppercase tracking-[0.2em]">
                        <ArrowRight size={10} /> Secure_Transaction_Protocols
                    </div>
                    <div className="mono text-[8px] text-[var(--text-muted)] tracking-widest hidden sm:block">
                        // END_OF_TRANSMISSION
                    </div>
                </div>
            </div>
        </div>
    )
}
