'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, Unlock, AlertCircle } from 'lucide-react'

export function UnlockForm({ slug }: { slug: string }) {
    const [password, setPassword] = useState('')
    const [status, setStatus] = useState<'idle' | 'decrypting' | 'failed' | 'success'>('idle')
    const router = useRouter()
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    // Focus the field on desktop only: on phones it would pop the keyboard open on load.
    useEffect(() => {
        if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus()
    }, [])

    // Auto-attempt unlock after user stops typing for 600ms
    useEffect(() => {
        if (!password) {
            setStatus('idle')
            return
        }

        if (debounceRef.current) clearTimeout(debounceRef.current)

        debounceRef.current = setTimeout(async () => {
            setStatus('decrypting')
            try {
                const res = await fetch(`/api/blog/${slug}/unlock`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password }),
                })

                if (res.ok) {
                    setStatus('success')
                    // Brief success flash before refresh
                    setTimeout(() => router.refresh(), 400)
                } else {
                    setStatus('failed')
                }
            } catch {
                setStatus('failed')
            }
        }, 600)

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [password, slug, router])

    // Reset failed state when user starts typing again
    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (status === 'failed') setStatus('idle')
        setPassword(e.target.value)
    }

    // Keep the form submit as backup (Enter key)
    async function handleUnlock(e: React.FormEvent) {
        e.preventDefault()
        if (!password || status === 'decrypting' || status === 'success') return
        setStatus('decrypting')
        try {
            const res = await fetch(`/api/blog/${slug}/unlock`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            })
            if (res.ok) {
                setStatus('success')
                setTimeout(() => router.refresh(), 400)
            } else {
                setStatus('failed')
            }
        } catch {
            setStatus('failed')
        }
    }

    const iconState = status === 'success'
        ? <Unlock size={32} className="text-[var(--green)]" />
        : status === 'decrypting'
            ? <Unlock size={32} className="text-[var(--green)] animate-bounce" />
            : status === 'failed'
                ? <AlertCircle size={32} className="text-[var(--red)] animate-shake" />
                : <Lock size={32} className="text-[var(--cyan)]" />

    const borderColor = status === 'success'
        ? 'border-[var(--green)] shadow-[0_0_20px_var(--green)]'
        : status === 'decrypting'
            ? 'border-[var(--green)] shadow-[0_0_20px_var(--green)] animate-pulse'
            : status === 'failed'
                ? 'border-[var(--red)] shadow-[0_0_20px_var(--red)]'
                : 'border-[var(--cyan)] shadow-[0_0_20px_var(--cyan-glow)]'

    const inputBorder = status === 'failed'
        ? 'border-[var(--red)] text-[var(--red)] shadow-[0_0_30px_rgba(255,64,64,0.15)] animate-shake'
        : status === 'success' || status === 'decrypting'
            ? 'border-[var(--green)] text-[var(--green)] opacity-60'
            : 'border-[rgba(0,245,255,0.1)] text-white focus:border-[var(--cyan)] focus:shadow-[0_0_40px_rgba(0,245,255,0.1)]'

    return (
        <div className="max-w-md mx-auto relative group">
            {/* Glow Effect */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-[var(--cyan)] to-[var(--cyan-glow)] rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>

            <div className="relative glass p-10 border-[rgba(0,245,255,0.2)] bg-[rgba(0,10,20,0.8)] shadow-2xl">
                <div className="flex flex-col items-center gap-6">
                    <div className={`w-20 h-20 rounded-3xl border-2 flex items-center justify-center transition-all duration-700 ${borderColor}`}>
                        {iconState}
                    </div>

                    <div className="text-center space-y-2">
                        <h2 className="text-2xl font-black mono text-white leading-none tracking-tighter uppercase italic">
                            {status === 'success' ? 'Access_Granted' : 'Authorization_Required'}
                        </h2>
                        <p className="mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest leading-relaxed">
                            {status === 'success'
                                ? 'Decryption successful. Loading payload…'
                                : 'This payload is protected by a 7r00t tactical lock. Enter authorization key to decrypt technical report.'}
                        </p>
                    </div>

                    <form onSubmit={handleUnlock} className="w-full space-y-4">
                        <p className="sr-only" role="status">{status === 'failed' ? 'Wrong password, try again.' : status === 'decrypting' ? 'Checking password…' : status === 'success' ? 'Unlocked. Loading the writeup…' : ''}</p>
                        <div className="relative">
                            <input
                                ref={inputRef}
                                type="password"
                                aria-label="Writeup password"
                                autoComplete="off"
                                value={password}
                                onChange={handleChange}
                                placeholder="[ENTER_DECRYPTION_KEY]"
                                disabled={status === 'decrypting' || status === 'success'}
                                className={`w-full bg-[rgba(0,245,255,0.03)] border-2 mono text-center text-sm py-4 rounded-lg transition-colors placeholder:text-[rgba(255,255,255,0.1)] placeholder:text-[9px] ${inputBorder}`}
                            />
                            {status === 'decrypting' && (
                                <p className="absolute -bottom-6 left-0 right-0 text-[var(--green)] mono text-[8px] uppercase tracking-widest text-center animate-pulse font-bold">
                                    [ VERIFYING ] Matching_Decryption_Key…
                                </p>
                            )}
                            {status === 'failed' && (
                                <p className="absolute -bottom-6 left-0 right-0 text-[var(--red)] mono text-[8px] uppercase tracking-widest text-center animate-fade-in font-bold">
                                    [ ERROR ] Invalid_Credentials_Stream
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={status === 'decrypting' || status === 'success'}
                            className="w-full py-4 bg-transparent border-2 border-[var(--cyan)] text-[var(--cyan)] mono text-[10px] uppercase font-black tracking-[0.3em] rounded-lg hover:bg-[var(--cyan)] hover:text-black transition-all duration-300 shadow-[0_0_20px_rgba(0,245,255,0.1)] group-hover:shadow-[0_0_40px_rgba(0,245,255,0.2)] disabled:opacity-50"
                        >
                            {status === 'success' ? 'DECRYPTION_COMPLETE ✓' : status === 'decrypting' ? 'DECRYPTING_BITSTREAM…' : 'EXECUTE_DECRYPTION →'}
                        </button>
                    </form>

                    <div className="flex items-center gap-1.5 opacity-30 mono text-[7px] uppercase tracking-widest mt-2">
                        <span className="w-1 h-1 rounded-full bg-[var(--cyan)] animate-pulse"></span>
                        Unlocks this writeup in this browser
                    </div>
                </div>
            </div>
        </div>
    )
}
