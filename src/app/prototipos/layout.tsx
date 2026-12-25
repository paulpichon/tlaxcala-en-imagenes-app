import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Prototipo",
  robots: { index: false, follow: false },
};

/** Pantallas provisionales con datos falsos: solo en desarrollo. Ver README.md. */
export default function LayoutPrototipos({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
