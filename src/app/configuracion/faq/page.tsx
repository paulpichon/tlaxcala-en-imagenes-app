
// =============================
// 📦 IMPORTACIONES CLIENT
// =============================

'use client';

import FooterSugerencias from '@/app/components/FooterSugerencias';
import HeaderSuperior from '@/app/components/HeaderSuperior';
import MenuPrincipal from '@/app/components/MenuPrincipal';
import NuevosUsuariosRegistrados from '@/app/components/NuevosUsuariosRegistrados';
import PantallaConfiguracion from '@/app/components/configuracion/PantallaConfiguracion';
import Publicidad from '@/app/components/Publicidad';
import Link from 'next/link';
import { useState } from 'react';
import { FiChevronDown } from "react-icons/fi";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";
import { PREGUNTAS } from "./preguntas";

// =============================
// 📄 Página de FAQ
// =============================

export default function PreguntasFrecuentes() {

  // Estado que controla qué pregunta está abierta
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
          <>      
            {/* Contenedor Principal */}
            <div className="contenedor_principal">
              {/* Row principal con grid de Bootstrap */}
              <div className="row g-0">
                
                {/* Contenedor menu lateral */}
                <div className="col-md-2 col-lg-2 col-xl-2">
                  <div className="contenedor_menu_lateral_inferior fixed-bottom">
                    {/* Menu principal de navegación */}
                    <MenuPrincipal />
                  </div>
                </div>
                {/* Fin Contenedor menu */}
      
                {/* Contenedor Contenido Principal */}
                <div className="col-md-10 col-lg-10 col-xl-6 contenedor_central_contenido">
                  
                  {/* Contenedor menu superior */}
                  <div className="contenedor_menu_superior sticky-top">
                    {/* Header Superior con búsqueda y perfil */}
                    <HeaderSuperior />
                  </div>
                  {/* Fin Contenedor menu principal */}
                  
                  {/* Contenedor del contenido principal - Centro de Ayuda */}
                  <div className="contenedor_contenido_principal">
                  <PantallaConfiguracion titulo="Preguntas frecuentes">
                    <h2 className="fw-bold mb-3" style={{ fontSize: "var(--tlx-letra-base)" }}>
                      Resolvemos tus dudas más comunes
                    </h2>

                    {PREGUNTAS.map((faq, index) => {
                      const isOpen = openIndex === index;

                      return (
                        <div key={faq.question} className="border-bottom">
                          <button
                            type="button"
                            onClick={() => setOpenIndex(isOpen ? null : index)}
                            aria-expanded={isOpen}
                            aria-controls={`respuesta-${index}`}
                            className={`${pantalla.pregunta} w-100 text-start d-flex justify-content-between align-items-center gap-3`}
                          >
                            {faq.question}
                            <FiChevronDown
                              size={18}
                              aria-hidden="true"
                              className={`${pantalla.flecha} ${isOpen ? pantalla.flecha_abierta : ""}`}
                            />
                          </button>

                          <div id={`respuesta-${index}`}>
                            {isOpen && <p className="text-secondary small mb-3">{faq.answer}</p>}
                          </div>
                        </div>
                      );
                    })}

                    <p className="text-muted small mt-3 mb-0 text-center">
                      Para más detalles, consulta nuestros{" "}
                      <Link href="/legal/terminos-y-condiciones" className="text-decoration-none">
                        Términos y Condiciones
                      </Link>
                      .
                    </p>
                  </PantallaConfiguracion>
                  </div>
                  {/* Fin Contenedor del contenido principal */}
                  
                </div>
                {/* Fin Contenedor Contenido Principal */}
      
                {/* Contenedor publicidad/sugerencias - Solo visible en pantallas XL */}
                <div className="col-xl-4 sugerencias">
                  
                  {/* Contenedor de contenido lateral */}
                  <div className="contenedor_sugerencias sticky-top p-3">
                    
                    {/* Contenedor de sugerencias */}
                    <div className="contenedor_sugerencias_seguir mt-4">
                      
                      {/* Sección: Nuevos usuarios registrados */}
                      <div className="row d-flex justify-content-center contenedor_border_divs_sugerencias">
                        {/* Widget de nuevos usuarios para seguir */}
                        <NuevosUsuariosRegistrados />
                      </div>
                      
                      {/* Sección: Publicidad */}
                      <div className="row d-flex justify-content-center contenedor_border_divs_sugerencias">
                        <div className="col-8">
                          {/* Banner publicitario */}
                          <Publicidad />
                        </div>
                      </div>
                      {/* Fin row publicidad */}
      
                      {/* Sección: Footer con enlaces y información */}
                      <div className="row d-flex justify-content-center mt-4">
                        <div className="col-12">
                          <div className="text-center mt-3">
                            {/* Footer del div sugerencias (Términos, Privacidad, Ayuda, etc.) */}
                            <FooterSugerencias />
                          </div>
                        </div>
                      </div>
                      
                    </div>
                    {/* Fin contenedor_sugerencias_seguir */}
                    
                  </div>
                  {/* Fin contenedor_sugerencias */}
                  
                </div>
                {/* Fin Contenedor publicidad/sugerencias */}
                
              </div>
              {/* Fin Row */}
            </div>
            {/* Fin Contenedor Principal */}
          </>
        );

}
