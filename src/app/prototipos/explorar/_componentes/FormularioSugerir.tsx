"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FiCheck } from "react-icons/fi";
import estilos from "../_ui/explorar.module.css";

const CAMPOS = [
  { nombre: "titulo", etiqueta: "¿Qué evento es?", maximo: 80, requerido: true },
  { nombre: "cuando", etiqueta: "¿Cuándo es?", maximo: 100, requerido: true },
  { nombre: "lugar", etiqueta: "¿Dónde es?", maximo: 100, requerido: true },
  { nombre: "fuente", etiqueta: "¿Dónde lo viste? (opcional)", maximo: 300, requerido: false },
];

/** Sugerencia para el equipo. No publica nada: el evento lo revisa y lo crea TlaxApp. */
export default function FormularioSugerir() {
  const [enviado, setEnviado] = useState(false);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setEnviado(true);
  };

  if (enviado) {
    return (
      <div className="text-center p-4" role="status">
        <FiCheck size={40} className={`${estilos.icono_estado} mb-3`} aria-hidden="true" />
        <p>Gracias. Revisaremos tu sugerencia antes de publicarla.</p>
        <Link href="/prototipos/explorar" className="btn btn-tlx">Volver a Eventos</Link>
      </div>
    );
  }
  return (
    <form className={`${estilos.seccion} px-3 pt-3`} onSubmit={enviar}>
      <p>Cuéntanos qué evento falta. TlaxApp lo confirma y lo publica.</p>
      {CAMPOS.map(({ nombre, etiqueta, maximo, requerido }) => (
        <div className="mb-3" key={nombre}>
          <label htmlFor={nombre} className="form-label">{etiqueta}</label>
          <input id={nombre} name={nombre} className="form-control" maxLength={maximo} required={requerido} autoComplete="off" />
        </div>
      ))}
      <button type="submit" className={`btn btn-tlx w-100 ${estilos.boton_voy}`}>Enviar sugerencia</button>
    </form>
  );
}
