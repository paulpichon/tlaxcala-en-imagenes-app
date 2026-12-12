// ===============================================
// 📄 Página Pública - Preguntas Frecuentes (FAQ)
// ===============================================
// Página pública optimizada para SEO
// Visible sin autenticación
// Diseñada similar a Términos y Condiciones

import { Metadata } from "next";
import condiciones from "@/app/ui/legal/PrivacidadTerminosCondiciones.module.css";
import { HeaderPrincipalTei } from "@/app/components/HeaderPrincipalTei";
import FooterMain from "@/app/components/FooterMain";
import Link from "next/link";
import { accesoAnticipadoCerrado } from "@/lib/cierre-acceso-anticipado";

// ===============================================
// 🌍 Base URL
// ===============================================

const baseUrl =
  process.env.NEXT_PUBLIC_BASE_URL || "https://tlaxapp.com";

const pageUrl = `${baseUrl}/legal/preguntas-frecuentes`;

// ===============================================
// 📚 Lista de FAQ
// ===============================================

// Las respuestas sobre cómo crear cuenta cambian solas al cierre del acceso anticipado.
export const dynamic = "force-dynamic";

const obtenerFaqs = (cerrado: boolean) => [
  {
    question: "¿Qué es TlaxApp?",
    answer:
      "TlaxApp es la red social de Tlaxcala: un espacio hecho por y para tlaxcaltecas donde compartes fotografías, descubres lo que pasa en el estado y conectas con su gente. Cada publicación puede llevar su ubicación, del municipio hasta la localidad.",
  },
  {
    question: "¿Puedo usar TlaxApp para publicar noticias o reportajes?",
    answer:
      "TlaxApp está enfocada en compartir fotografías, experiencias, lugares y contenido local de Tlaxcala. Por ahora no está pensada para la difusión de noticias o reportajes, aunque este enfoque podría ampliarse en el futuro.",
  },
  {
    question: "¿Necesito crear una cuenta para usar TlaxApp?",
    answer: cerrado
      ? "Puedes explorar las secciones públicas. Para publicar contenido, comentar o seguir usuarios necesitas una cuenta. El acceso anticipado ya cerró y muy pronto TlaxApp abrirá al público."
      : "Puedes explorar las secciones públicas. Para publicar contenido, comentar o seguir usuarios necesitas crear una cuenta, que está disponible solo por invitación durante el acceso anticipado.",
  },
  {
    question: "¿Cómo creo una cuenta?",
    answer: cerrado
      ? "El acceso anticipado de TlaxApp ya cerró. Estamos preparando la apertura al público: muy pronto podrás crear tu cuenta con tu correo electrónico. Síguenos en Instagram para enterarte primero."
      : "Actualmente TlaxApp funciona con acceso anticipado por invitación. Regístrate en la lista de espera desde la página de inicio; cuando recibas tu invitación podrás crear tu cuenta con tu correo electrónico.",
  },
  {
    question: "Olvidé mi contraseña, ¿qué hago?",
    answer:
      "Desde la pantalla de inicio de sesión selecciona '¿Olvidaste tu contraseña?' y sigue las instrucciones enviadas a tu correo electrónico.",
  },
  {
    question: "¿Cómo puedo reportar contenido inapropiado?",
    answer:
      "Con tu sesión iniciada, abre el menú de opciones de la publicación y selecciona 'Reportar publicación'. El equipo de moderación revisará cada caso conforme a nuestras políticas.",
  },
  {
    question: "¿Cómo elimino mi cuenta?",
    answer:
      "Puedes solicitar la eliminación desde la configuración de tu perfil. La eliminación es permanente y no puede revertirse.",
  },
  {
    question: "¿Cómo protegen mi información?",
    answer:
      "Utilizamos cifrado, autenticación segura y buenas prácticas de seguridad para proteger la información de nuestros usuarios.",
  },
  {
    question: "¿Cuánto tarda soporte en responder?",
    answer:
      "Nuestro equipo de soporte normalmente responde en un plazo de 24 a 48 horas hábiles.",
  },
];

// ===============================================
// 🏷️ Metadata SEO optimizada
// ===============================================

export const metadata: Metadata = {
  title: "Preguntas Frecuentes",
  description:
    "Consulta las preguntas frecuentes sobre TlaxApp. Aprende cómo crear tu cuenta, publicar contenido, proteger tu información y contactar soporte.",

  keywords: [
    "Preguntas frecuentes TlaxApp",
    "FAQ TlaxApp",
    "Ayuda TlaxApp",
    "Soporte TlaxApp",
    "Red social Tlaxcala",
    "Cómo usar TlaxApp",
  ],

  authors: [{ name: "TlaxApp" }],

  alternates: {
    canonical: pageUrl,
  },

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    title: "Preguntas Frecuentes | TlaxApp",
    description:
      "Resuelve tus dudas sobre cómo usar TlaxApp y conocer sus funciones.",
    url: pageUrl,
    siteName: "TlaxApp",
    images: [
      {
        url: `${baseUrl}/assets/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Preguntas Frecuentes TlaxApp",
      },
    ],
    locale: "es_MX",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Preguntas Frecuentes | TlaxApp",
    description:
      "Encuentra respuestas a las preguntas más comunes sobre TlaxApp.",
    images: [`${baseUrl}/assets/og-image.png`],
  },
};

// ===============================================
// 📄 Componente Principal
// ===============================================

export default function FAQPublica() {
  const faqs = obtenerFaqs(accesoAnticipadoCerrado());

  // =======================================================
  // 📊 FAQ Structured Data
  // =======================================================

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  // =======================================================
  // 📍 Breadcrumb Structured Data
  // =======================================================

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Preguntas Frecuentes",
        item: pageUrl,
      },
    ],
  };

  return (
    <>
      {/* FAQ Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd),
        }}
      />

      {/* Breadcrumb Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd),
        }}
      />

      <div className="container-fluid container-xl">
        <div className="row justify-content-center contenedor_principal">

          {/* Header público */}
          <HeaderPrincipalTei />

          {/* Contenedor principal */}
          <div className="col-sm-12 col-md-10 col-lg-8">
            <div className={condiciones.contenedor_formulario}>

              {/* Encabezado */}
              <div className={condiciones.contenedor_titulos}>
                <h1 className={condiciones.titulo}>
                  Preguntas Frecuentes
                </h1>
                <p className={condiciones.fecha}>
                  Última actualización: <strong>Octubre 2026</strong>
                </p>
              </div>

              {/* Contenido FAQ */}
              <div className={condiciones.contenido}>
                {faqs.map((faq, index) => (
                  <div key={index} className="mb-4">
                    <h2 style={{ fontSize: "18px" }}>
                      {index + 1}. {faq.question}
                    </h2>
                    <p>{faq.answer}</p>
                  </div>
                ))}
              </div>

            </div>
          </div>

          {/* Botón volver */}
          <div className="text-center mt-4 mb-5">
            <Link
              href="/"
              className="btn btn-outline-secondary btn-sm"
            >
              ← Volver al inicio
            </Link>
          </div>

          {/* Footer público */}
          <FooterMain />

        </div>
      </div>
    </>
  );
}