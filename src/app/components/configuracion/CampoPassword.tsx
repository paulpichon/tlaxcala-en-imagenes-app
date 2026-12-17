"use client";

import { useState, type ComponentProps } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { MAX_PASSWORD } from "@/lib/validaciones";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";

type Props = Omit<ComponentProps<"input">, "type" | "className"> & {
  id: string;
  label: string;
  error?: string;
};

/** Campo de contraseña de las pantallas de seguridad, con botón para mostrarla. */
export default function CampoPassword({ id, label, error, ...input }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="mb-3 text-start">
      <label className="form-label fw-medium" htmlFor={id}>
        {label}
      </label>
      <div className="position-relative">
        <input
          maxLength={MAX_PASSWORD}
          autoComplete="current-password"
          {...input}
          id={id}
          type={visible ? "text" : "password"}
          className={`form-control ${pantalla.campo} ${pantalla.campo_password} ${error ? "is-invalid" : ""}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className={pantalla.ver_password}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        >
          {visible ? <FiEyeOff size={20} aria-hidden="true" /> : <FiEye size={20} aria-hidden="true" />}
        </button>
      </div>
      {error && (
        <div id={`${id}-error`} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </div>
  );
}
