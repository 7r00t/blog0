import { prisma } from "@/lib/prisma";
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
        if (!source) return "—";
        if (['PAYPAL', 'BMAC', 'CRYPTO'].includes(source)) return source;
        if (source.length < 6) return source;
        // Mask middle digits: 254725***075
        return source.slice(0, 6) + "***" + source.slice(-3);
    };

    const STATUS: Record<string, { label: string; dot: string }> = {
        SUCCESS: { label: "Paid", dot: "var(--green)" },
        FAILED: { label: "Failed", dot: "var(--red)" },
        REDIRECTED: { label: "Redirected", dot: "var(--orange)" },
        PENDING: { label: "Pending", dot: "var(--text-dim)" },
    };

    return (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[600px]">
                    <thead>
                        <tr className="text-xs text-[var(--text-dim)] border-b border-[var(--border-subtle)]">
                            <th className="px-4 py-2.5 font-normal">Reference</th>
                            <th className="px-4 py-2.5 font-normal">From</th>
                            <th className="px-4 py-2.5 font-normal text-right">Amount</th>
                            <th className="px-4 py-2.5 font-normal">Status</th>
                            <th className="px-4 py-2.5 font-normal text-right">When</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                        {transactions.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-4 py-12 text-center text-sm text-[var(--text-muted)]">
                                    No transactions yet.
                                </td>
                            </tr>
                        ) : (
                            transactions.map((tx) => {
                                const s = STATUS[tx.status] ?? { label: tx.status, dot: "var(--text-dim)" };
                                return (
                                    <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors">
                                        <td className="px-4 py-2.5 font-code text-xs text-[var(--text-muted)]">
                                            {tx.receiptNumber || `${tx.checkoutRequestId.split("_")[2]?.substring(0, 8) ?? "—"}…`}
                                        </td>
                                        <td className="px-4 py-2.5 font-code text-xs">{maskPhone(tx.phoneNumber)}</td>
                                        <td className="px-4 py-2.5 text-right tabular-nums">
                                            {tx.amount === 0 ? "—" : `KES ${tx.amount.toLocaleString()}`}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                                                <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dot }} />
                                                {s.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-xs text-[var(--text-dim)] whitespace-nowrap">
                                            {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
