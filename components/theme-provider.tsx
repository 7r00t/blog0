"use client";

import * as React from "react";

export type Theme = "dark" | "light";

type ThemeContextValue = {
    theme: Theme;
    setTheme: (theme: Theme) => void;
};

const ThemeContext = React.createContext<ThemeContextValue | undefined>(undefined);

function applyTheme(theme: Theme) {
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
    try {
        localStorage.setItem("theme", theme);
    } catch {
        /* private browsing */
    }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setThemeState] = React.useState<Theme>("dark");
    const [mounted, setMounted] = React.useState(false);

    React.useEffect(() => {
        const stored = localStorage.getItem("theme");
        const resolved: Theme =
            stored === "light" || stored === "dark"
                ? stored
                : window.matchMedia("(prefers-color-scheme: dark)").matches
                  ? "dark"
                  : "light";
        setThemeState(resolved);
        applyTheme(resolved);
        setMounted(true);
    }, []);

    const setTheme = React.useCallback((next: Theme) => {
        setThemeState(next);
        applyTheme(next);
    }, []);

    return (
        <ThemeContext.Provider value={{ theme: mounted ? theme : "dark", setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextValue {
    const ctx = React.useContext(ThemeContext);
    if (!ctx) {
        throw new Error("useTheme must be used within ThemeProvider");
    }
    return ctx;
}
