"use client";

import { cn } from "@/lib/utils";

/** Empty box that turns into a hand-drawn red cross once the task is done. */
export function CheckBox({
  checked,
  onToggle,
  label,
  color,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  color?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={checked ? `Marquer « ${label} » comme à faire` : `Marquer « ${label} » comme faite`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className={cn(
        "relative grid size-[22px] shrink-0 cursor-pointer place-items-center rounded-[7px] border-[1.5px] transition-[border-color,background-color,transform] active:scale-90",
        checked
          ? "border-transparent bg-danger-soft"
          : "border-border-strong bg-surface hover:border-[var(--box-color)]",
      )}
      style={{ "--box-color": color ?? "var(--accent)" } as React.CSSProperties}
    >
      {checked ? (
        <svg viewBox="0 0 24 24" className="size-[22px] text-danger" fill="none" aria-hidden>
          <path
            className="cross-stroke"
            d="M6 6.5 L18 17.5"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            className="cross-stroke"
            d="M18 6 L6.5 18"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      ) : null}
    </button>
  );
}
