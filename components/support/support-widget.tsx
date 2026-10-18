"use client";

import { useEffect, useRef, useState } from "react";
import { Bitcoin, Check, CheckCircle2, Coffee, Copy, CreditCard, Heart, Loader2, Smartphone, XCircle } from "lucide-react";

type Props = {
    noun: "writeup" | "article";
    heading: string;
    message: string;
    coffeeUrl: string;
    paypalUrl: string;
    mpesa: boolean;
    presetAmounts: number[];
    btcAddress: string;
    btcQrSvg: string | null;
};

type Panel = "mpesa" | "crypto" | null;
type PayState = "idle" | "sending" | "waiting" | "success" | "error";

const POLL_MS = 3_000;
const POLL_TIMEOUT_MS = 120_000;

function trackIntent(channel: string) {
    fetch("/api/payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel }),
        keepalive: true,
    }).catch(() => {});
}

function MethodButton({ active, color, icon, label, ...rest }: {
    active?: boolean; color: string; icon: React.ReactNode; label: string;
} & ({ href: string; onClick?: () => void } | { href?: undefined; onClick: () => void })) {
    const className = "flex items-center justify-center gap-2 px-4 py-3 rounded-lg border mono text-xs font-bold uppercase tracking-wider transition-all hover:-translate-y-0.5";
    const style = {
        color,
        borderColor: `color-mix(in srgb, ${color} ${active ? 70 : 35}%, transparent)`,
        background: `color-mix(in srgb, ${color} ${active ? 16 : 7}%, transparent)`,
    };
    const body = <>{icon}<span className="text-[var(--text)]">{label}</span></>;
    return rest.href ? (
        <a href={rest.href} target="_blank" rel="noopener noreferrer" onClick={rest.onClick} className={className} style={style}>{body}</a>
    ) : (
        <button type="button" onClick={rest.onClick} aria-expanded={active} className={className} style={style}>{body}</button>
    );
}

export function SupportWidget(props: Props) {
    const { noun, heading, message, coffeeUrl, paypalUrl, mpesa, presetAmounts, btcAddress, btcQrSvg } = props;
    const [panel, setPanel] = useState<Panel>(null);

    // M-Pesa state
    const [amount, setAmount] = useState(String(presetAmounts[Math.min(2, presetAmounts.length - 1)] ?? 500));
    const [phone, setPhone] = useState("");
    const [state, setState] = useState<PayState>("idle");
    const [note, setNote] = useState("");
    const [checkoutId, setCheckoutId] = useState<string | null>(null);
    const pollStarted = useRef(0);

    // BTC copy state
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (state !== "waiting" || !checkoutId) return;
        pollStarted.current = Date.now();
        const timer = setInterval(async () => {
            if (Date.now() - pollStarted.current > POLL_TIMEOUT_MS) {
                clearInterval(timer);
                setState("error");
                setNote("We didn't hear back from M-Pesa. If you entered your PIN, the payment may still go through — check your SMS.");
                return;
            }
            try {
                const res = await fetch(`/api/mpesa/status?checkoutRequestId=${encodeURIComponent(checkoutId)}`);
                const data = await res.json();
                if (data.status === "SUCCESS") {
                    clearInterval(timer);
                    setState("success");
                    setNote("Payment received — thank you so much! 🙏");
                } else if (data.status === "FAILED") {
                    clearInterval(timer);
                    setState("error");
                    setNote(data.message || "The payment was cancelled or didn't go through.");
                }
            } catch {
                /* keep polling */
            }
        }, POLL_MS);
        return () => clearInterval(timer);
    }, [state, checkoutId]);

    async function sendStk(e: React.FormEvent) {
        e.preventDefault();
        setState("sending");
        setNote("");
        try {
            const res = await fetch("/api/mpesa/stkpush", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ phone, amount: Number(amount) }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.CheckoutRequestID) throw new Error(data.error || "Couldn't start the payment.");
            setCheckoutId(data.CheckoutRequestID);
            setState("waiting");
            setNote("Check your phone and enter your M-Pesa PIN to confirm.");
        } catch (err) {
            setState("error");
            setNote(err instanceof Error ? err.message : "Couldn't start the payment.");
        }
    }

    function resetMpesa() {
        setState("idle");
        setNote("");
        setCheckoutId(null);
    }

    async function copyAddress() {
        try {
            await navigator.clipboard.writeText(btcAddress);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    }

    const busy = state === "sending" || state === "waiting";
    const toggle = (p: Exclude<Panel, null>) => setPanel((cur) => (cur === p ? null : p));

    return (
        <section aria-labelledby="support-heading" className="my-16 rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="p-6 md:p-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                    <p className="mono text-[10px] uppercase tracking-[0.2em] text-[var(--green)] flex items-center gap-2">
                        <Heart size={12} className="text-[var(--red)]" /> Support
                    </p>
                    <h2 id="support-heading" className="mt-2 text-xl md:text-2xl font-black mono text-[var(--text)] uppercase tracking-tight">
                        {heading || "Fuel the research"}
                    </h2>
                    <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed max-w-lg">
                        {message || `If this ${noun} helped you, consider supporting the next one.`}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap md:grid md:grid-cols-2 md:w-[300px]">
                    {coffeeUrl && <MethodButton href={coffeeUrl} onClick={() => trackIntent("BMAC")} color="#FF813F" icon={<Coffee size={16} />} label="Coffee" />}
                    {paypalUrl && <MethodButton href={paypalUrl} onClick={() => trackIntent("PAYPAL")} color="#0070BA" icon={<CreditCard size={16} />} label="PayPal" />}
                    {mpesa && <MethodButton onClick={() => toggle("mpesa")} active={panel === "mpesa"} color="#52B043" icon={<Smartphone size={16} />} label="M-Pesa" />}
                    {btcAddress && (
                        <MethodButton onClick={() => { toggle("crypto"); if (panel !== "crypto") trackIntent("CRYPTO"); }} active={panel === "crypto"} color="#F7931A" icon={<Bitcoin size={16} />} label="Bitcoin" />
                    )}
                </div>
            </div>

            {panel === "mpesa" && mpesa && (
                <div className="border-t border-[var(--border)] p-6 md:p-8 bg-[color-mix(in_srgb,#52B043_4%,transparent)]">
                    {state === "success" ? (
                        <div className="flex items-center gap-3 text-[#52B043] mono text-sm">
                            <CheckCircle2 size={20} /> {note}
                        </div>
                    ) : (
                        <form onSubmit={sendStk} className="grid gap-5 md:grid-cols-2 md:items-end">
                            <div>
                                <span className="mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] block mb-2">Amount (KES)</span>
                                <div className="flex flex-wrap gap-2">
                                    {presetAmounts.map((a) => (
                                        <button
                                            key={a}
                                            type="button"
                                            disabled={busy}
                                            onClick={() => setAmount(String(a))}
                                            className={`mono text-xs px-3 py-2 rounded border transition-colors ${amount === String(a) ? "border-[#52B043] text-[#52B043] bg-[color-mix(in_srgb,#52B043_12%,transparent)]" : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                                        >
                                            {a.toLocaleString()}
                                        </button>
                                    ))}
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min={10}
                                        max={150000}
                                        step={1}
                                        value={amount}
                                        disabled={busy}
                                        onChange={(e) => setAmount(e.target.value)}
                                        aria-label="Custom amount in KES"
                                        className="w-24 px-3 py-2 rounded border border-[var(--border)] bg-transparent mono text-xs text-[var(--text)] focus:outline-none focus:border-[#52B043]"
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="mpesa-phone" className="mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] block mb-2">Safaricom number</label>
                                <div className="flex gap-2">
                                    <input
                                        id="mpesa-phone"
                                        type="tel"
                                        inputMode="tel"
                                        autoComplete="tel"
                                        placeholder="0712 345 678"
                                        value={phone}
                                        disabled={busy}
                                        onChange={(e) => setPhone(e.target.value)}
                                        required
                                        className="flex-1 min-w-0 px-3 py-2 rounded border border-[var(--border)] bg-transparent mono text-sm text-[var(--text)] focus:outline-none focus:border-[#52B043]"
                                    />
                                    <button
                                        type="submit"
                                        disabled={busy}
                                        className="shrink-0 px-4 py-2 rounded bg-[#52B043] text-black mono text-xs font-black uppercase tracking-wider hover:opacity-90 disabled:opacity-60 flex items-center gap-2"
                                    >
                                        {busy ? <Loader2 size={14} className="animate-spin" /> : null}
                                        {state === "sending" ? "Sending…" : state === "waiting" ? "Waiting…" : `Pay ${Number(amount) ? Number(amount).toLocaleString() : ""}`}
                                    </button>
                                </div>
                            </div>
                            <p className="md:col-span-2 mono text-[11px] text-[var(--text-dim)]">
                                You&apos;ll get an M-Pesa prompt on your phone — enter your PIN to confirm. Nothing is charged until you do.
                            </p>
                            {note && (
                                <p className={`md:col-span-2 mono text-xs flex items-start gap-2 ${state === "error" ? "text-[var(--red)]" : "text-[var(--cyan)]"}`} role="status">
                                    {state === "error" ? <XCircle size={14} className="shrink-0 mt-0.5" /> : <Loader2 size={14} className="shrink-0 mt-0.5 animate-spin" />}
                                    <span>{note}{state === "error" && <> <button type="button" onClick={resetMpesa} className="underline ml-1">Try again</button></>}</span>
                                </p>
                            )}
                        </form>
                    )}
                </div>
            )}

            {panel === "crypto" && btcAddress && (
                <div className="border-t border-[var(--border)] p-6 md:p-8 flex flex-col sm:flex-row items-center gap-6 bg-[color-mix(in_srgb,#F7931A_4%,transparent)]">
                    {btcQrSvg && (
                        // Generated server-side by the qrcode library from a validated address.
                        <div className="w-36 h-36 shrink-0 rounded-lg overflow-hidden bg-white p-1" aria-label="Bitcoin address QR code" role="img" dangerouslySetInnerHTML={{ __html: btcQrSvg }} />
                    )}
                    <div className="min-w-0 w-full">
                        <span className="mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] block mb-2">Bitcoin (BTC) address</span>
                        <div className="flex items-center gap-2">
                            <code className="flex-1 min-w-0 mono text-xs px-3 py-2.5 rounded border border-[var(--border)] text-[var(--text)] break-all">{btcAddress}</code>
                            <button
                                type="button"
                                onClick={copyAddress}
                                className="shrink-0 mono text-xs flex items-center gap-1.5 px-3 py-2.5 rounded bg-[#F7931A] text-black font-bold hover:opacity-90"
                            >
                                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                            </button>
                        </div>
                        <p className="mono text-[11px] text-[var(--text-dim)] mt-2">Send only BTC on the Bitcoin network to this address.</p>
                    </div>
                </div>
            )}
        </section>
    );
}
