import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex h-[420px] items-center justify-center rounded-xl border border-dashed border-border/40 bg-gradient-to-b from-muted/20 to-transparent", className)}>
      <div className="mx-auto flex max-w-[360px] flex-col items-center justify-center text-center animate-fade-in">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/50 border border-border/30 mb-5">
          {icon}
        </div>
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{description}</p>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}
