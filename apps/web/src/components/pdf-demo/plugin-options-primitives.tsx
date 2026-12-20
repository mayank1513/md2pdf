"use client";

import { ChevronDown } from "lucide-react";

export const OptionHint = ({ text }: { text: string }) => (
  <span className="relative inline-flex items-center group ml-1 align-middle">
    <button
      type="button"
      aria-label={text}
      className="w-3.5 h-3.5 rounded-full border border-border text-[9px] font-bold text-muted-foreground inline-flex items-center justify-center cursor-help hover:text-foreground hover:border-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary"
    >
      ?
    </button>
    <span
      role="tooltip"
      className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-52 px-2.5 py-1.5 rounded-lg bg-popover text-popover-foreground border border-border shadow-md text-[11px] leading-snug font-normal z-30"
    >
      {text}
    </span>
  </span>
);

export const AccordionSection = ({
  id,
  title,
  icon: Icon,
  badge,
  isOpen,
  onToggle,
  disabled,
  children,
}: {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  isOpen: boolean;
  onToggle: (id: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) => (
  <div
    className={`rounded-xl border border-border/60 bg-background/60 overflow-hidden ${
      disabled ? "opacity-55" : ""
    }`}
  >
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => onToggle(id)}
      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted/50 transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="text-xs font-semibold text-foreground truncate">
          {title}
        </span>
        {badge ? (
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
            {badge}
          </span>
        ) : null}
      </div>
      <ChevronDown
        className={`w-3.5 h-3.5 text-muted-foreground transition-transform shrink-0 ${
          isOpen ? "rotate-180" : ""
        }`}
      />
    </button>
    {isOpen ? (
      <div className="px-3 pb-3 pt-2 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {children}
      </div>
    ) : null}
  </div>
);
