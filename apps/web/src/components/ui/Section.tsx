interface SectionProps {
  title: string;
  children: React.ReactNode;
}

/**
 * Shared card section with uppercase title.
 * Used in Settings, could be used in any grouped content.
 */
export default function Section({ title, children }: SectionProps) {
  return (
    <section className="mb-8">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
        {title}
      </h2>
      <div className="bg-card rounded-lg border border-card-border px-4 divide-y divide-card-border">
        {children}
      </div>
    </section>
  );
}
