"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DEFAULT_CONFIG } from "@/lib/default-config";

type Box = { slug: string; name: string; difficulty: string | null; os: string | null; locked: boolean };
type Line = { id: number; content: ReactNode; kind?: "input" | "error" | "accent" };

const PROMPT = "guest@7r00t:~$";
const PAGES: Record<string, string> = { home: "/", blog: "/blog", pwned: "/pwned", about: "/about" };
const COMMANDS = ["help", "whoami", "ls", "cat", "open", "goto", "pwned", "clear", "history", "exit", "sudo"];

const FILES: Record<string, string> = {
    "about.txt": `${DEFAULT_CONFIG.name} aka 7r00t — ${DEFAULT_CONFIG.heroSubtitle}`,
    "contact.txt": `email: ${DEFAULT_CONFIG.contactEmail}\nctf team: ${DEFAULT_CONFIG.ctfTeam}`,
    "motto.txt": DEFAULT_CONFIG.motto,
    "flag.txt": "cat: flag.txt: Permission denied. Nice try though — go root a box instead.",
};

let lineId = 0;
const line = (content: ReactNode, kind?: Line["kind"]): Line => ({ id: ++lineId, content, kind });

function isTypingTarget(el: EventTarget | null) {
    if (!(el instanceof HTMLElement)) return false;
    return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

export function TerminalEasterEgg() {
    const pathname = usePathname();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [lines, setLines] = useState<Line[]>([]);
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [boxes, setBoxes] = useState<Box[] | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const disabled = pathname?.startsWith("/admin");

    useEffect(() => {
        if (disabled) return;
        const onKey = (e: globalThis.KeyboardEvent) => {
            if ((e.key === "`" || e.key === "~") && !isTypingTarget(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                setOpen((o) => !o);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [disabled]);

    const loadBoxes = useCallback(async () => {
        if (boxes) return boxes;
        try {
            const res = await fetch("/api/terminal");
            const data: Box[] = res.ok ? await res.json() : [];
            setBoxes(data);
            return data;
        } catch {
            return [];
        }
    }, [boxes]);

    useEffect(() => {
        if (!open) return;
        if (lines.length === 0) {
            // First open: print the banner once.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setLines([
                line("7r00t shell v1.0 — type 'help' to list commands, 'exit' or Esc to close.", "accent"),
            ]);
        }
        loadBoxes();
        const t = setTimeout(() => inputRef.current?.focus(), 30);
        document.body.style.overflow = "hidden";
        return () => {
            clearTimeout(t);
            document.body.style.overflow = "";
        };
    }, [open, lines.length, loadBoxes]);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }, [lines]);

    async function run(raw: string) {
        const cmdLine = raw.trim();
        const out: Line[] = [line(<><span className="text-[var(--green)]">{PROMPT}</span> {cmdLine}</>, "input")];
        if (cmdLine) setHistory((h) => [...h, cmdLine]);
        const [cmd, ...args] = cmdLine.split(/\s+/);
        const arg = args.join(" ");

        switch (cmd?.toLowerCase()) {
            case "":
            case undefined:
                break;
            case "help":
                out.push(
                    line(
                        <pre className="whitespace-pre-wrap">{`  whoami              who runs this box
  ls [writeups]       list files / rooted machines
  cat <file>          read a file (try about.txt)
  open <box>          open a writeup (tab completes)
  goto <page>         home | blog | pwned | about
  pwned               quick stats
  history             previous commands
  clear               clear the screen
  exit                close the terminal`}</pre>,
                    ),
                );
                break;
            case "whoami":
                out.push(line(`7r00t — ${DEFAULT_CONFIG.typewriter.join(" · ")}`));
                break;
            case "ls": {
                if (/^writeups\/?$/.test(arg)) {
                    const list = await loadBoxes();
                    out.push(...(list.length ? list.map((b) => line(
                        <span>
                            <span className="text-[var(--cyan)]">{b.slug}</span>
                            <span className="text-[var(--text-dim)]">  {[b.difficulty, b.os, b.locked ? "locked" : null].filter(Boolean).join(" · ")}</span>
                        </span>,
                    )) : [line("writeups/ is empty")]));
                } else if (!arg) {
                    out.push(line(<span><span className="text-[var(--cyan)]">writeups/</span>  {Object.keys(FILES).join("  ")}</span>));
                } else {
                    out.push(line(`ls: cannot access '${arg}': No such file or directory`, "error"));
                }
                break;
            }
            case "cat":
                if (!arg) out.push(line("usage: cat <file>", "error"));
                else if (FILES[arg]) out.push(line(<pre className="whitespace-pre-wrap">{FILES[arg]}</pre>, arg === "flag.txt" ? "error" : undefined));
                else out.push(line(`cat: ${arg}: No such file or directory`, "error"));
                break;
            case "open":
            case "cd": {
                if (cmd === "cd" && (!arg || arg === "~" || arg === "writeups")) {
                    out.push(line("you're already home. try 'ls writeups' then 'open <box>'."));
                    break;
                }
                const list = await loadBoxes();
                const target = arg.replace(/^writeups\//, "").toLowerCase();
                const match = list.find((b) => b.slug === target) ?? list.find((b) => b.name.toLowerCase() === target);
                if (match) {
                    out.push(line(`opening ${match.name}…`, "accent"));
                    setOpen(false);
                    router.push(`/blog/${match.slug}`);
                } else {
                    out.push(line(`open: ${arg || "<box>"}: not found. try 'ls writeups'`, "error"));
                }
                break;
            }
            case "goto":
                if (PAGES[arg]) {
                    out.push(line(`navigating to ${arg}…`, "accent"));
                    setOpen(false);
                    router.push(PAGES[arg]);
                } else {
                    out.push(line(`goto: unknown page '${arg}'. pages: ${Object.keys(PAGES).join(" | ")}`, "error"));
                }
                break;
            case "pwned": {
                const list = await loadBoxes();
                const count = (d: string) => list.filter((b) => b.difficulty === d).length;
                out.push(line(`${list.length} machines rooted — easy ${count("Easy")} · medium ${count("Medium")} · hard ${count("Hard")} · insane ${count("Insane")}`));
                break;
            }
            case "history":
                out.push(...history.map((h, i) => line(`  ${i + 1}  ${h}`)));
                break;
            case "clear":
                setLines([]);
                setInput("");
                return;
            case "exit":
                setOpen(false);
                break;
            case "sudo":
                out.push(line("guest is not in the sudoers file. This incident will be reported.", "error"));
                break;
            case "rm":
                out.push(line("nice try. this box has backups.", "error"));
                break;
            default:
                out.push(line(`${cmd}: command not found. type 'help'`, "error"));
        }

        setLines((prev) => [...prev, ...out]);
        setInput("");
        setHistoryIndex(-1);
    }

    async function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Escape") {
            setOpen(false);
        } else if (e.key === "Enter") {
            run(input);
        } else if (e.key === "ArrowUp" && history.length) {
            e.preventDefault();
            const i = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
            setHistoryIndex(i);
            setInput(history[i]);
        } else if (e.key === "ArrowDown" && historyIndex !== -1) {
            e.preventDefault();
            const i = historyIndex + 1;
            setHistoryIndex(i >= history.length ? -1 : i);
            setInput(i >= history.length ? "" : history[i]);
        } else if (e.key === "Tab") {
            e.preventDefault();
            const [cmd, ...rest] = input.split(" ");
            if (rest.length === 0) {
                const hit = COMMANDS.filter((c) => c.startsWith(cmd));
                if (hit.length === 1) setInput(`${hit[0]} `);
                return;
            }
            const partial = rest.join(" ");
            let options: string[] = [];
            if (cmd === "open" || cmd === "cd") options = (await loadBoxes()).map((b) => b.slug);
            else if (cmd === "cat") options = Object.keys(FILES);
            else if (cmd === "goto") options = Object.keys(PAGES);
            const hits = options.filter((o) => o.startsWith(partial));
            if (hits.length === 1) setInput(`${cmd} ${hits[0]}`);
            else if (hits.length > 1) setLines((prev) => [...prev, line(hits.join("  "))]);
        }
    }

    if (disabled || !open) return null;

    return (
        <div
            className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-6"
            onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Terminal"
        >
            <div className="w-full max-w-3xl h-[70vh] sm:h-[60vh] flex flex-col rounded-t-xl sm:rounded-xl border border-[var(--border)] bg-[#05070a]/95 shadow-[0_0_60px_var(--green-glow)] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[#0b0f14]">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                        <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
                        <span className="w-3 h-3 rounded-full bg-[#28c840]" />
                    </div>
                    <span className="mono text-[11px] text-[#8b949e]">guest@7r00t: ~</span>
                    <button onClick={() => setOpen(false)} className="mono text-[11px] text-[#8b949e] hover:text-[var(--red)]">esc</button>
                </div>
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 mono text-[13px] leading-relaxed text-[#c9d1d9]" onClick={() => inputRef.current?.focus()}>
                    {lines.map((l) => (
                        <div
                            key={l.id}
                            className={l.kind === "error" ? "text-[#ff7b72]" : l.kind === "accent" ? "text-[#00FF41]" : undefined}
                        >
                            {l.content}
                        </div>
                    ))}
                    <div className="flex items-center gap-2">
                        <span className="text-[#00FF41] shrink-0">{PROMPT}</span>
                        <input
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={onKeyDown}
                            className="flex-1 bg-transparent outline-none text-[#e6edf3] caret-[#00FF41] min-w-0"
                            spellCheck={false}
                            autoComplete="off"
                            autoCapitalize="off"
                            aria-label="Terminal input"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
