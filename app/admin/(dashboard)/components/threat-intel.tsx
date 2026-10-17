import { ShieldAlert, ExternalLink, Rss } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ThreatArticle {
    title: string;
    link: string;
    pubDate: string;
}

async function fetchThreatIntel(): Promise<ThreatArticle[]> {
    try {
        // Fetching from The Hacker News RSS as a reliable cybersecurity feed
        const res = await fetch("https://feeds.feedburner.com/TheHackersNews", {
            next: { revalidate: 3600 } // Cache for 1 hour
        });

        if (!res.ok) throw new Error("Failed to fetch RSS");

        const xml = await res.text();
        const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];

        const articles = items.slice(0, 6).map(item => {
            const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/) || item.match(/<title>(.*?)<\/title>/);
            const linkMatch = item.match(/<link>(.*?)<\/link>/) || item.match(/<feedburner:origLink>(.*?)<\/feedburner:origLink>/);
            const dateMatch = item.match(/<pubDate>(.*?)<\/pubDate>/);

            return {
                title: titleMatch ? titleMatch[1] : "Unknown Intel",
                link: linkMatch ? linkMatch[1] : "#",
                pubDate: dateMatch ? dateMatch[1] : new Date().toISOString()
            };
        });

        return articles;
    } catch (e) {
        console.error("Threat Intel Fetch Error:", e);
        return [];
    }
}

export async function ThreatIntel() {
    const articles = await fetchThreatIntel();

    return (
        <div className="glass p-6 border-l-[var(--red)] relative h-full flex flex-col max-h-[400px] overflow-hidden">
            <div className="absolute -inset-0.5 bg-gradient-to-br from-[rgba(255,64,64,0.05)] to-transparent opacity-100 rounded-xl blur pointer-events-none"></div>

            <h3 className="text-xl font-bold mono flex items-center justify-between gap-2 mb-4 shrink-0 relative z-10">
                <div className="flex items-center gap-2">
                    <ShieldAlert className="text-[var(--red)] animate-pulse" size={20} />
                    <span className="text-white">global_threat_intel</span>
                </div>
                <div className="flex items-center gap-1 bg-[rgba(255,64,64,0.1)] px-2 py-0.5 rounded text-[var(--red)] text-[8px] uppercase tracking-widest border border-[rgba(255,64,64,0.2)]">
                    <Rss size={8} /> LIVE
                </div>
            </h3>

            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar relative z-10">
                {articles.length === 0 ? (
                    <div className="text-center py-6 text-[var(--text-muted)] mono text-xs">
                        Intel feed temporarily offline.
                    </div>
                ) : (
                    articles.map((article, i) => (
                        <a
                            key={i}
                            href={article.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex flex-col gap-1 border-b border-[rgba(255,255,255,0.05)] pb-3 last:border-0 last:pb-0 hover:bg-[rgba(255,255,255,0.02)] p-2 -mx-2 rounded transition-colors"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <span className="mono text-xs font-bold text-[var(--red)] group-hover:text-white transition-colors line-clamp-2 leading-tight">
                                    {article.title}
                                </span>
                                <ExternalLink size={12} className="text-[var(--text-muted)] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <div className="flex justify-between items-center gap-2">
                                <span className="mono text-[9px] text-[var(--text-dim)] uppercase">
                                    [THN_SOURCE]
                                </span>
                                <span className="mono text-[9px] text-[var(--text-muted)] opacity-80">
                                    {formatDistanceToNow(new Date(article.pubDate), { addSuffix: true })}
                                </span>
                            </div>
                        </a>
                    ))
                )}
            </div>
        </div>
    );
}
