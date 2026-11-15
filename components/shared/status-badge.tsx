import {
  CircleCheck,
  CircleAlert,
  Clock,
  CircleMinus,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: { icon: CircleMinus, style: "bg-muted text-muted-foreground" },
  success: { icon: CircleCheck, style: "bg-success-surface text-success" },
  warning: { icon: Clock, style: "bg-warning-surface text-warning" },
  danger: { icon: CircleAlert, style: "bg-accent text-accent-foreground" },
  info: { icon: Info, style: "bg-info-surface text-info" },
};

export function StatusBadge({
  label,
  tone = "neutral",
  className,
}: {
  label: string;
  tone?: keyof typeof tones;
  className?: string;
}) {
  const { icon: Icon, style } = tones[tone];
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        style,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="break-words">{label}</span>
    </span>
  );
}
