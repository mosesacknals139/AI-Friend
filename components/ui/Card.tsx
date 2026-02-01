import { HTMLAttributes } from "react";

export function Card({ children, className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-xl border border-border bg-white p-6 shadow-card ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
