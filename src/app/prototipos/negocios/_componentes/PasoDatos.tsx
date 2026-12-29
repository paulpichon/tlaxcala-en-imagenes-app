import Campo from "./Campo";
import type { Giro } from "../_datos/giros";
import { MAX_DESCRIPCION, type Datos, type Errores } from "../_datos/registro";
import base from "../../explorar/_ui/explorar.module.css";

interface Props { datos: Datos; errores: Errores; giro?: Giro; cambiar: (cambios: Partial<Datos>) => void }

export default function PasoDatos({ datos, errores, giro, cambiar }: Props) {
  const campo = (id: "nombre" | "cedula" | "institucion" | "permiso" | "telefono" | "whatsapp" | "correo" | "facebook" | "instagram" | "tiktok" | "sitioWeb") =>
    ({ id, value: datos[id], error: errores[id], alCambiar: (valor: string) => cambiar({ [id]: valor }) });
  const errorRedes = errores.facebook || errores.instagram || errores.tiktok || errores.sitioWeb;

  return (
    <>
      <Campo {...campo("nombre")} etiqueta="Nombre del negocio" maxLength={80} />

      <div className="mb-3">
        <label htmlFor="descripcion" className="form-label">¿Qué ofreces?</label>
        <textarea
          id="descripcion" rows={4} maxLength={MAX_DESCRIPCION} value={datos.descripcion}
          className={`form-control ${errores.descripcion ? "is-invalid" : ""}`} aria-invalid={!!errores.descripcion}
          aria-describedby="descripcion-ayuda" onChange={(e) => cambiar({ descripcion: e.target.value })}
        />
        <div id="descripcion-ayuda" className={errores.descripcion ? "invalid-feedback" : "form-text"}>
          {errores.descripcion ?? `${datos.descripcion.length} de ${MAX_DESCRIPCION}`}
        </div>
      </div>

      {giro?.requiereCedula && (
        <>
          <Campo {...campo("cedula")} etiqueta="Cédula profesional" inputMode="numeric" maxLength={8} ayuda="Se muestra en tu ficha." />
          <Campo {...campo("institucion")} etiqueta="Institución que expidió el título" maxLength={120} ayuda="Se muestra en tu ficha." />
        </>
      )}
      {giro?.pide && <Campo {...campo("permiso")} etiqueta={giro.pide} maxLength={60} ayuda="Solo lo ve el equipo de TlaxApp. No envíes documentos." />}

      <h2 className={`${base.titulo} mt-4`}>¿Cómo te contactan?</h2>
      <p className={base.detalle}>Agrega al menos uno. Lo verá cualquier persona.</p>
      <Campo {...campo("telefono")} etiqueta="Teléfono" type="tel" inputMode="tel" maxLength={16} />
      <Campo {...campo("whatsapp")} etiqueta="WhatsApp" type="tel" inputMode="tel" maxLength={16} />
      {datos.telefono && !datos.whatsapp && (
        <button type="button" className="btn btn-outline-secondary mb-3" onClick={() => cambiar({ whatsapp: datos.telefono })}>
          Mi WhatsApp es el mismo número
        </button>
      )}
      <Campo {...campo("correo")} etiqueta="Correo" type="email" maxLength={120} />

      <details className="mb-3" open={errorRedes ? true : undefined}>
        <summary className={`${base.titulo} py-2`}>Redes sociales (opcional)</summary>
        <div className="pt-2">
          <Campo {...campo("facebook")} etiqueta="Facebook" type="url" inputMode="url" placeholder="https://facebook.com/…" maxLength={200} />
          <Campo {...campo("instagram")} etiqueta="Instagram" type="url" inputMode="url" placeholder="https://instagram.com/…" maxLength={200} />
          <Campo {...campo("tiktok")} etiqueta="TikTok" type="url" inputMode="url" placeholder="https://tiktok.com/@…" maxLength={200} />
          <Campo {...campo("sitioWeb")} etiqueta="Sitio web" type="url" inputMode="url" placeholder="https://…" maxLength={200} />
        </div>
      </details>
    </>
  );
}
