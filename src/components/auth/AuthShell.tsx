import { Logo } from '@/components/common/Logo';

const rows = [
  { label: 'Google', width: 'w-[78%]' },
  { label: 'Meta', width: 'w-[56%]' },
  { label: 'TikTok', width: 'w-[34%]' },
];

/** Split layout: brand panel with an abstract ROAS ledger on the left, the form on the right. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        <Logo className="[&_span]:text-primary-foreground [&_rect:first-child]:fill-[#fffdf9]/15" />
        <div className="max-w-md space-y-8">
          <h2 className="display text-5xl font-medium leading-[1.05]">
            Every peso, traced to the campaign that earned it.
          </h2>
          <p className="max-w-[44ch] text-base text-primary-foreground/80">
            One ledger for Google, Meta and TikTok spend, with ROAS you can act on the same day.
          </p>
          <ul aria-hidden className="space-y-3 pt-2">
            {rows.map((r, i) => (
              <li key={r.label} className="rise flex items-center gap-4" style={{ '--i': i + 2 } as React.CSSProperties}>
                <span className="w-14 text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground/70">
                  {r.label}
                </span>
                <span className="h-2 flex-1 rounded-full bg-primary-foreground/15">
                  <span className={`block h-2 rounded-full bg-primary-foreground ${r.width}`} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-primary-foreground/70">AI-powered advertising intelligence</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="rise w-full max-w-sm space-y-8">
          <Logo className="lg:hidden" />
          {children}
        </div>
      </section>
    </main>
  );
}
