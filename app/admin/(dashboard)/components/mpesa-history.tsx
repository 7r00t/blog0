import { prisma } from "@/lib/prisma";
import { DollarSign, CheckCircle2, XCircle, Clock, ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export async function MpesaHistory() {
    let transactions: any[] = [];
    try {
        transactions = await prisma.$queryRaw`
            SELECT id, "checkoutRequestId", "phoneNumber", amount, status, "resultDesc", "receiptNumber", "createdAt", "updatedAt"
            FROM "MpesaTransaction"
            ORDER BY "createdAt" DESC
            LIMIT 100
        `;
    } catch (e) {
        console.error("MpesaHistory fetch error:", e);
    }

    const maskPhone = (source: string) => {
        if (!source) return "UNKNOWN";
        if (['PAYPAL', 'BMAC', 'CRYPTO'].includes(source)) return source;
        if (source.length < 6) return source;
        // Mask middle digits: 254725***075
        return source.slice(0, 6) + "***" + source.slice(-3);
    };

    return (
        <div className="glass border-[var(--border)] overflow-hidden rounded-xl">
            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-2)]">
                <h3 className="text-sm font-bold mono uppercase tracking-widest flex items-center gap-2">
                    <DollarSign size={16} className="text-[#52B043]" /> Finance_Ops_Log
                </h3>
                <span className="mono text-[9px] text-[var(--text-dim)] font-normal border border-[#52B043]/30 text-[#52B043] px-2 py-0.5 rounded-full bg-[#52B043]/10">
                    GLOBAL CHANNELS
                </span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                        <tr className="bg-[rgba(255,255,255,0.01)] mono text-[9px] text-[var(--text-muted)] uppercase tracking-wider border-b border-[var(--border)]">
                            <th className="p-3">Ref_ID</th>
                            <th className="p-3">Client_Source</th>
                            <th className="p-3 text-right">Volume (KES)</th>
                            <th className="p-3">Status</th>
                            <th className="p-3 text-right">Timestamp</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                        {transactions.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="p-8 text-center mono text-[var(--text-muted)] text-xs">
                                    NO_TRANSACTIONS_DETECTED
                                </td>
                            </tr>
                        ) : (
                            transactions.map((tx) => (
                                <tr key={tx.id} className="hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                                    <td className="p-3 mono text-[10px] text-[var(--text-dim)] font-medium">
                                        {tx.receiptNumber ? (
                                            <span className="text-[#52B043]">{tx.receiptNumber}</span>
                                        ) : (
                                            <span>{tx.checkoutRequestId.split('_')[2]?.substring(0, 8)}...</span>
                                        )}
                                    </td>
                                    <td className="p-3 mono text-[10px] text-white">
                                        {maskPhone(tx.phoneNumber)}
                                    </td>
                                    <td className="p-3 mono text-[11px] font-bold text-white text-right">
                                        {tx.amount === 0 ? '---' : `Ksh ${tx.amount.toLocaleString()}`}
                                    </td>
                                    <td className="p-3">
                                        <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded mono text-[9px] font-bold uppercase tracking-wider ${tx.status === 'SUCCESS' ? 'text-[#52B043] bg-[rgba(82,176,67,0.1)] border border-[rgba(82,176,67,0.2)]' :
                                            tx.status === 'FAILED' ? 'text-[var(--red)] bg-[rgba(255,64,64,0.1)] border border-[rgba(255,64,64,0.2)]' :
                                                tx.status === 'REDIRECTED' ? 'text-[#F7931A] bg-[rgba(247,147,26,0.1)] border border-[rgba(247,147,26,0.2)]' :
                                                    'text-[var(--cyan)] bg-[rgba(0,245,255,0.1)] border border-[rgba(0,245,255,0.2)]'
                                            }`}>
                                            {tx.status === 'SUCCESS' && <CheckCircle2 size={10} />}
                                            {tx.status === 'FAILED' && <XCircle size={10} />}
                                            {tx.status === 'REDIRECTED' && <ExternalLink size={10} />}
                                            {tx.status === 'PENDING' && <Clock size={10} className="animate-pulse" />}
                                            {tx.status}
                                        </div>
                                    </td>
                                    <td className="p-3 mono text-[10px] text-[var(--text-dim)] text-right">
                                        {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
