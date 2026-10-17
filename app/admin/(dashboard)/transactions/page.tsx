import { MpesaHistory } from "../components/mpesa-history";
import { DollarSign } from "lucide-react";

export default function TransactionsPage() {
    return (
        <div className="p-6 md:p-12">
            <div className="max-w-7xl mx-auto space-y-8">
                <header className="mb-8">
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <DollarSign className="text-[#52B043]" size={32} />
                        Financial_Operations
                    </h1>
                    <p className="mono text-xs text-[var(--text-muted)] mt-2 uppercase tracking-widest flex items-center gap-2">
                        // SECURE LEDGER <span className="w-2 h-2 rounded-full bg-[#52B043] animate-pulse glow-[#52B043]" /> LIVE TRACKING
                    </p>
                </header>

                <section>
                    <MpesaHistory />
                </section>
            </div>
        </div>
    );
}
