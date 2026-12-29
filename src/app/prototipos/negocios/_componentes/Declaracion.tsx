import type { Datos, Errores } from "../_datos/registro";
import estilos from "../_ui/negocios.module.css";

export default function Declaracion({ datos, errores, cambiar }: { datos: Datos; errores: Errores; cambiar: (cambios: Partial<Datos>) => void }) {
  return (
    <div className={`${estilos.declaracion} p-3 mb-3`}>
      <label className={estilos.casilla}>
        <input
          id="declaracion" type="checkbox" className={`form-check-input ${errores.declaracion ? "is-invalid" : ""}`} checked={datos.declaracion}
          aria-invalid={!!errores.declaracion} aria-describedby={errores.declaracion ? "declaracion-error" : undefined}
          onChange={(e) => cambiar({ declaracion: e.target.checked })}
        />
        <span>
          Represento a este negocio, cuento con los permisos que exige su actividad y soy responsable de lo que publico sobre él. Acepto la
          Política de admisión de giros comerciales de TlaxApp.
        </span>
      </label>
      {errores.declaracion && <p id="declaracion-error" className="text-danger mb-0 mt-2" role="alert">{errores.declaracion}</p>}
    </div>
  );
}
