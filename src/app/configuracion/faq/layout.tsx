// =============================
// 📄 FAQ LAYOUT - SERVER COMPONENT
// =============================

// ❌ NO usar 'use client'
// Este archivo debe ser Server Component
// porque contiene metadata y structured data

import type { Metadata } from "next";
import "../../ui/fonts";
import ProtectedRoute from "@/components/ProtectedRoute";
import { FavoritoProvider } from "@/context/FavoritoContext";
import { PREGUNTAS } from "./preguntas";

// =============================
// 🌍 Configuración Base URL
// =============================

const baseUrl =
  process.env.NEXT_PUBLIC_BASE_URL || "https://tlaxapp.com";

// Ruta real de esta página (AJUSTA si es diferente)
const pageUrl = `${baseUrl}/configuracion/faq`;

// =============================
// 🏷️ METADATA SEO COMPLETA
// =============================

export const metadata: Metadata = {
  title: "Preguntas Frecuentes",
  description:
    "Resuelve tus dudas sobre cuentas, publicaciones, seguridad y soporte en TlaxApp. Encuentra respuestas rápidas y claras en nuestra sección de Preguntas Frecuentes.",

  keywords: [
    "TlaxApp",
    "FAQ TlaxApp",
    "Ayuda TlaxApp",
    "Soporte TlaxApp",
    "Red social Tlaxcala",
    "Cómo usar TlaxApp",
  ],

  authors: [{ name: "TlaxApp" }],

  robots: {
    index: true,
    follow: true,
  },

  alternates: {
    canonical: pageUrl, // 🔥 Canonical optimizado
  },

  openGraph: {
    title: "Preguntas Frecuentes | TlaxApp",
    description:
      "Encuentra respuestas sobre cuentas, publicaciones y seguridad en TlaxApp.",
    url: pageUrl,
    siteName: "TlaxApp",
    type: "website",
    images: [
      {
        url: `${baseUrl}/assets/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: "Preguntas Frecuentes TlaxApp",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Preguntas Frecuentes | TlaxApp",
    description:
      "Resuelve tus dudas sobre TlaxApp en nuestra sección de FAQ.",
    images: [`${baseUrl}/assets/og-image.jpg`],
  },
};

// =============================
// 📄 LAYOUT COMPONENT
// =============================

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* =============================
          📊 STRUCTURED DATA (FAQ SCHEMA)
          Esto permite que Google muestre
          preguntas desplegables en resultados
      ============================== */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: PREGUNTAS.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })),
          }),
        }}
      />

      {/* Protección de ruta */}
      <ProtectedRoute>
          <FavoritoProvider>{children}</FavoritoProvider>
      </ProtectedRoute>
    </>
  );
}
