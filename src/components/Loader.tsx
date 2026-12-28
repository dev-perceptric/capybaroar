"use client";

// The four-pixel loader, in the color of the text around it, and the burst for big moments.
export function Loader({ size = 6, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`loader ${className}`} style={{ "--l": `${size}px` } as React.CSSProperties} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
