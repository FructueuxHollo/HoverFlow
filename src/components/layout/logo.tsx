import { cn } from "@/lib/utils";

/** HoverFlow mark: a check that doubles as a sailboat, riding on the waves. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id="hf-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#818cf8" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#hf-g)" />
      {/* Sail: the space under the check's long stroke. */}
      <path d="M13 16.9L22.4 6.6V17.4H13.4Z" fill="white" fillOpacity=".38" />
      <path
        d="M7.4 12.6l4.2 4.2L22.4 5.2"
        fill="none"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Hull */}
      <path
        d="M5.6 18.8H26.4L23.6 22.4Q23.2 23 22.4 23H9.6Q8.8 23 8.4 22.4Z"
        fill="white"
        stroke="white"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 26q1.83-1.3 3.67 0t3.67 0t3.67 0t3.67 0t3.67 0t3.67 0"
        fill="none"
        stroke="white"
        strokeOpacity=".7"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M9.2 29q1.6-1.1 3.2 0t3.2 0t3.2 0t3.2 0"
        fill="none"
        stroke="white"
        strokeOpacity=".4"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
