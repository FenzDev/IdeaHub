import type { ReactNode } from "react";

export function Notice({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: "error" | "success" | "info";
}) {
  const styles = {
    error: "border-red-300 bg-red-50 text-red-800",
    success: "border-emerald-300 bg-emerald-50 text-emerald-800",
    info: "border-line bg-surface text-muted",
  };
  return <div className={`rounded-md border p-3 text-sm ${styles[tone]}`}>{children}</div>;
}
