import { ExternalLink } from "lucide-react";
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
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] flex flex-col h-[360px]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)] shrink-0">
                <h3 className="text-sm font-medium">Security news</h3>
                <span className="text-xs text-[var(--text-dim)]">The Hacker News</span>
            </div>

            <div className="flex-1 overflow-y-auto">
                {articles.length === 0 ? (
                    <p className="px-5 py-10 text-center text-sm text-[var(--text-muted)]">Couldn&apos;t load the feed right now.</p>
                ) : (
                    <ul className="divide-y divide-[var(--border-subtle)]">
                        {articles.map((article, i) => (
                            <li key={i}>
                                <a
                                    href={article.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group flex items-start gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors"
                                >
                                    <span className="flex-1 min-w-0">
                                        <span className="block text-sm leading-snug line-clamp-2 group-hover:underline underline-offset-4 decoration-white/30">
                                            {article.title}
                                        </span>
                                        <span className="block text-xs text-[var(--text-dim)] mt-1">
                                            {formatDistanceToNow(new Date(article.pubDate), { addSuffix: true })}
                                        </span>
                                    </span>
                                    <ExternalLink size={14} className="mt-0.5 shrink-0 text-[var(--text-dim)] opacity-0 group-hover:opacity-100 transition-opacity" />
                                </a>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
