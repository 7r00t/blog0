import Link from "next/link";
import { Award, Mail, Globe, Zap, Hash } from "lucide-react";
import { TypewriterText } from "@/components/typewriter";
import { MotionWrapper } from "@/components/motion-wrapper";
import { getSiteConfig } from "@/lib/pwned";
import { getHomeData } from "@/lib/home";
import { toCardPost } from "@/lib/post-cards";
import { absoluteUrl } from "@/lib/site";
import { ArticleCard, WriteupCard } from "@/components/listing/cards";
import { CurrentlyHacking } from "@/components/home/currently-hacking";
import { ActivityHeatmap } from "@/components/home/activity-heatmap";
import { SubscribeStrip } from "@/components/home/subscribe-strip";

// Hand-entered stats that duplicate live numbers below are dropped in favour of real counts.
const LIVE_STAT_LABELS = /machine|writeup|pwned|rooted|boxes/i;

export default async function HomePage() {
  const [config, home] = await Promise.all([getSiteConfig(), getHomeData()]);

  const stats = [
    { val: home.stats.boxesRooted, label: "Boxes Rooted", live: true },
    { val: home.stats.cves, label: "CVEs Exploited", live: true },
    { val: home.stats.articles + home.stats.writeups, label: "Posts Published", live: true },
    ...config.stats
      .filter((s: { label: string }) => !LIVE_STAT_LABELS.test(s.label))
      .map((s: { val: string; label: string }) => ({ ...s, live: false })),
  ]
    // A live count of 0 (e.g. no CVEs yet) reads as a weakness in the hero; leave it out.
    .filter((s) => !(s.live && Number(s.val) === 0))
    .slice(0, 5);

  // Grids sized to what's there, so 2 posts don't leave an empty third column.
  const cols = (n: number) => (n >= 3 ? "md:grid-cols-3" : n === 2 ? "md:grid-cols-2" : "md:grid-cols-1 max-w-xl");
  const statCols = ["lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4", "lg:grid-cols-5"][Math.max(stats.length, 1) - 1];

  return (
    <>
      <MotionWrapper>
        {/* Hero */}
        <section className="relative min-h-[90vh] flex items-center pt-20">
          <div className="max-w-6xl mx-auto px-6 py-20 w-full">
            <div className="max-w-3xl">
              <p className="mono text-[var(--green)] text-sm mb-4 tracking-widest uppercase flex items-center gap-2">
                <Zap size={14} className="animate-pulse" /> $ whoami
              </p>
              <h1 className="text-4xl md:text-7xl font-bold mono mb-6 leading-tight">
                <span className="text-[var(--text)]">{config.heroTitle}</span>
              </h1>
              <h2 className="text-xl md:text-3xl font-light mono mb-8 h-12 md:h-10">
                <TypewriterText strings={config.typewriter} />
              </h2>
              <p className="text-[var(--text-dim)] text-base md:text-lg leading-relaxed mb-10 max-w-2xl">
                {config.heroSubtitle}
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/writeups" className="px-6 py-3 bg-[var(--green)] text-black font-bold mono text-sm rounded hover:bg-[var(--green-dim)] transition-colors">
                  Browse Writeups
                </Link>
                <Link href="/blog" className="px-6 py-3 border border-[var(--border)] text-[var(--green)] font-mono text-sm rounded hover:border-[var(--green)] hover:bg-[var(--green-glow)] transition-all">
                  Read the Blog
                </Link>
                <a href={`mailto:${config.contactEmail}`} className="px-6 py-3 border border-[var(--border)] text-[var(--text-muted)] mono text-sm rounded hover:text-[var(--green)] transition-all">
                  Contact
                </a>
              </div>
            </div>

            {/* Stats */}
            <div className={`mt-14 grid grid-cols-2 sm:grid-cols-3 ${statCols} gap-3 md:gap-4 max-w-5xl`}>
              {stats.map((stat) => (
                <div key={stat.label} className="glass p-4 border-b-2 border-b-transparent hover:border-b-[var(--green)] transition-all duration-500">
                  <div className="text-2xl md:text-3xl font-black mono text-[var(--green)] glow-text">{stat.val}</div>
                  <div className="text-[10px] text-[var(--text-muted)] mono mt-1 uppercase tracking-wider flex items-center gap-1.5">
                    {stat.live && <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse" title="Live count" />}
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Certifications */}
            {config.certs?.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] mr-1 flex items-center gap-1.5"><Award size={12} /> Certified</span>
                {config.certs.map((cert: { name: string; full: string; color: string; url?: string }) => {
                  const style = { color: cert.color, borderColor: `color-mix(in srgb, ${cert.color} 40%, transparent)` };
                  const className = "mono text-[10px] font-bold uppercase px-2.5 py-1 rounded border";
                  return cert.url ? (
                    <a key={cert.name} href={cert.url} target="_blank" rel="noopener noreferrer" title={`${cert.full || cert.name} — verify`} className={`${className} hover:bg-white/5 transition-colors`} style={style}>
                      {cert.name}
                    </a>
                  ) : (
                    <span key={cert.name} title={cert.full} className={className} style={style}>
                      {cert.name}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="absolute right-0 top-20 bottom-0 w-48 md:w-72 opacity-10 overflow-hidden pointer-events-none select-none">
            <MatrixRain />
          </div>
        </section>
      </MotionWrapper>

      {/* Currently hacking */}
      {home.hacking && (
        <section className="max-w-6xl mx-auto px-6 pb-12">
          <MotionWrapper>
            <CurrentlyHacking {...home.hacking} />
          </MotionWrapper>
        </section>
      )}

      {/* Featured */}
      {home.featured && (
        <section className="max-w-6xl mx-auto px-6 py-12" id="featured">
          <MotionWrapper>
            <SectionHeader prompt="cat featured.md" title="Featured" />
          </MotionWrapper>
          <div className="mt-10">
            <MotionWrapper>
              <ArticleCard post={toCardPost(home.featured)} featured featuredLabel="Featured" />
            </MotionWrapper>
          </div>
        </section>
      )}

      {/* Latest articles */}
      {home.latestArticles.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 py-12" id="blog">
          <MotionWrapper>
            <SectionHeader prompt="ls blog/ --recent" title="From the Blog" href="/blog" linkLabel="All articles" />
          </MotionWrapper>
          <div className={`grid ${cols(home.latestArticles.length)} gap-6 mt-10`}>
            {home.latestArticles.map((post, i) => (
              <MotionWrapper key={post.id} delay={i * 0.1}>
                <ArticleCard post={toCardPost(post)} />
              </MotionWrapper>
            ))}
          </div>
        </section>
      )}

      {/* Latest writeups */}
      <section className="max-w-6xl mx-auto px-6 py-12" id="writeups">
        <MotionWrapper>
          <SectionHeader prompt="ls writeups/ --recent" title="Latest Writeups" href="/writeups" linkLabel="All writeups" />
        </MotionWrapper>
        <div className={`grid ${home.latestWriteups.length === 0 ? "md:grid-cols-3" : cols(home.latestWriteups.length)} gap-5 mt-10`}>
          {home.latestWriteups.map((post, i) => (
            <MotionWrapper key={post.id} delay={i * 0.1}>
              <WriteupCard post={toCardPost(post)} />
            </MotionWrapper>
          ))}
          {home.latestWriteups.length === 0 && (
            <p className="md:col-span-3 text-center mono text-[var(--text-muted)] py-12">No writeups published yet.</p>
          )}
        </div>
      </section>

      {/* Topics + activity */}
      <section className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-2 gap-6">
          <MotionWrapper>
            <div className="glass rounded-2xl border border-[var(--border-subtle)] p-6 md:p-8 h-full">
              <p className="mono text-[var(--green)] text-sm mb-2 opacity-70 tracking-widest">$ grep -c topics</p>
              <h2 className="mono text-xl font-black uppercase tracking-tight mb-6">Explore by topic</h2>
              {home.topics.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {home.topics.map((t) => (
                    <Link
                      key={t.name}
                      href={t.href}
                      className="mono text-xs px-3 py-1.5 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--green)] hover:border-[var(--green)] transition-colors flex items-center gap-1.5"
                    >
                      <Hash size={11} className="opacity-50" />{t.name}
                      <span className="text-[var(--text-dim)]">{t.count}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mono text-xs text-[var(--text-dim)]">Topics appear here once posts are tagged.</p>
              )}
            </div>
          </MotionWrapper>
          <MotionWrapper delay={0.1}>
            <div className="glass rounded-2xl border border-[var(--border-subtle)] p-6 md:p-8 h-full">
              <p className="mono text-[var(--green)] text-sm mb-2 opacity-70 tracking-widest">$ git log --since=6.months</p>
              <h2 className="mono text-xl font-black uppercase tracking-tight mb-6">Publishing activity</h2>
              <ActivityHeatmap days={home.heatmap} />
            </div>
          </MotionWrapper>
        </div>
      </section>

      {/* Subscribe */}
      <section className="max-w-6xl mx-auto px-6 py-12">
        <MotionWrapper>
          <SubscribeStrip feedUrl={absoluteUrl("/feed.xml")} />
        </MotionWrapper>
      </section>

      {/* Contact */}
      <section className="max-w-6xl mx-auto px-6 pt-16" id="contact">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <MotionWrapper direction="left">
            <div>
              <SectionHeader prompt="cat contact.js" title="Secure Communication" />
              <p className="text-[var(--text-muted)] mono text-sm mt-8 mb-10 leading-relaxed">
                Open to collaboration on security research, CTF teams, and tactical engagements.
                Feel free to reach out via encrypted channels or primary mail.
              </p>
              <div className="flex flex-wrap gap-4">
                <a href={`mailto:${config.contactEmail}`} className="mono text-xs flex items-center gap-2 px-4 py-2 rounded bg-[var(--surface-2)] border border-[var(--border)] hover:text-[var(--green)] hover:border-[var(--green)] transition-all">
                  <Mail size={14} /> {config.contactEmail}
                </a>
                <a href="https://github.com/7r00t" target="_blank" rel="noopener noreferrer" className="mono text-xs flex items-center gap-2 px-4 py-2 rounded bg-[var(--surface-2)] border border-[var(--border)] hover:text-[var(--green)] hover:border-[var(--green)] transition-all">
                  <Globe size={14} /> GitHub
                </a>
              </div>
              <div className="mt-16 opacity-30 italic mono text-xs uppercase tracking-[0.3em]">
                {"// "}{config.motto}
              </div>
            </div>
          </MotionWrapper>

          <MotionWrapper direction="right" delay={0.2}>
            <div className="glass p-1 border-t-0 rounded-lg overflow-hidden shadow-2xl relative">
              <div className="h-8 bg-[#1a1a1a] border-b border-[var(--border)] flex items-center px-4 gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]"></div>
                <span className="ml-2 mono text-[10px] text-[var(--text-muted)] opacity-50 uppercase tracking-widest">contact.js</span>
              </div>
              <div className="p-6 bg-[#0a0a0a]/80 backdrop-blur-xl">
                <pre className="mono text-xs leading-relaxed overflow-x-auto text-[var(--text-muted)]">
                  <code className="block">
                    <span className="text-purple-400">const</span> contact = {"{\n"}
                    {"  "}name: <span className="text-[var(--green)]">&apos;{config.heroTitle}&apos;</span>,{"\n"}
                    {"  "}email: <span className="text-[var(--green)]">&apos;{config.contactEmail}&apos;</span>,{"\n"}
                    {"  "}skills: [<span className="text-orange-400">&apos;Cybersecurity&apos;</span>, <span className="text-orange-400">&apos;Penetration Testing&apos;</span>],{"\n"}
                    {"  "}motto: <span className="text-[var(--green)]">&apos;{config.motto}&apos;</span>{"\n"}
                    {"};"}
                  </code>
                </pre>
              </div>
            </div>
          </MotionWrapper>
        </div>
      </section>
    </>
  );
}

function SectionHeader({ prompt, title, href, linkLabel }: { prompt: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="mono text-[var(--green)] text-sm mb-2 opacity-70 tracking-widest">$ {prompt}</p>
        <h2 className="text-3xl font-bold mono uppercase tracking-tight">{title}</h2>
        <div className="mt-3 h-0.5 w-12 bg-[var(--green)] shadow-[0_0_10px_var(--green)]" />
      </div>
      {href && (
        <Link href={href} className="mono text-[11px] uppercase tracking-widest text-[var(--text-muted)] hover:text-[var(--green)] transition-colors whitespace-nowrap">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

function MatrixRain() {
  const chars = "アイウエオカキクケコ0123456789ABCDEF<>/{}[]".split("");
  return (
    <div className="font-mono text-[var(--green)] text-xs leading-5 whitespace-pre overflow-hidden h-full">
      {Array.from({ length: 20 }, (_, i) => (
        <div
          key={i}
          className="inline-block animate-pulse"
          style={{ animationDelay: `${i * 0.1}s`, opacity: ((i * 37) % 80) / 100 + 0.2 }}
        >
          {Array.from({ length: 40 }, (_, j) => chars[(i * 7 + j * 13 + i * j) % chars.length]).join("\n")}
        </div>
      ))}
    </div>
  );
}
