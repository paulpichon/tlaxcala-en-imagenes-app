import type { InputHTMLAttributes } from "react";
import estilos from "../_ui/negocios.module.css";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  id: string;
  etiqueta: string;
  error?: string;
  ayuda?: string;
  alCambiar: (valor: string) => void;
}

export default function Campo({ id, etiqueta, error, ayuda, alCambiar, ...input }: Props) {
  const descrito = error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined;
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{etiqueta}</label>
      <input
        id={id} autoComplete="off" {...input} className={`form-control ${estilos.campo} ${error ? "is-invalid" : ""}`}
        aria-invalid={!!error} aria-describedby={descrito} onChange={(e) => alCambiar(e.target.value)}
      />
      {error ? <div id={`${id}-error`} className="invalid-feedback">{error}</div> : ayuda && <div id={`${id}-ayuda`} className="form-text">{ayuda}</div>}
    </div>
  );
}
