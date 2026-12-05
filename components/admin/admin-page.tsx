// Page frame for admin screens: same outer width and header as the dashboard,
// so every page's title starts in the same place.

const WIDTH = {
    narrow: "max-w-3xl",
    medium: "max-w-4xl",
    wide: "max-w-none",
} as const;

export function AdminPage({
    title,
    description,
    actions,
    width = "narrow",
    children,
}: {
    title: string;
    description?: React.ReactNode;
    actions?: React.ReactNode;
    width?: keyof typeof WIDTH;
    children: React.ReactNode;
}) {
    return (
        <div className="px-5 py-8 md:px-10 md:py-10">
            <div className="max-w-6xl mx-auto">
                <header className="flex flex-wrap items-end justify-between gap-4 mb-8">
                    <div className="min-w-0">
                        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                        {description && <p className="text-sm text-[var(--text-muted)] mt-1 max-w-2xl">{description}</p>}
                    </div>
                    {actions && <div className="flex items-center gap-2">{actions}</div>}
                </header>
                <div className={WIDTH[width]}>{children}</div>
            </div>
        </div>
    );
}
