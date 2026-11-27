import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s | Painel" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-sage-50">
      <style>{"body{background-color:var(--color-sage-50)}"}</style>
      {children}
    </div>
  );
}
