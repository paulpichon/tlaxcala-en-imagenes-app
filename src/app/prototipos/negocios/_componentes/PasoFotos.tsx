import type { ChangeEvent } from "react";
import { FiCamera, FiImage, FiPlus, FiX } from "react-icons/fi";
import { MAX_FOTOS } from "../_datos/registro";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

/** Direcciones locales (`blob:`): las fotos se ven, pero no salen del teléfono. */
export interface Fotos { logo: string | null; portada: string | null; galeria: string[] }

interface Props {
  fotos: Fotos;
  cambiarFotos: (cambios: Partial<Fotos>) => void;
}

export default function PasoFotos({ fotos, cambiarFotos }: Props) {
  const elegir = (e: ChangeEvent<HTMLInputElement>, usar: (urls: string[]) => void, limite: number) => {
    const urls = [...(e.target.files ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, limite).map((f) => URL.createObjectURL(f));
    e.target.value = ""; // permite volver a elegir la misma foto
    if (urls.length) usar(urls);
  };
  const quitar = (url: string) => {
    URL.revokeObjectURL(url);
    cambiarFotos({ galeria: fotos.galeria.filter((f) => f !== url) });
  };
  const reemplazar = (clave: "logo" | "portada") => ([url]: string[]) => {
    const anterior = fotos[clave];
    if (anterior) URL.revokeObjectURL(anterior);
    cambiarFotos({ [clave]: url });
  };

  return (
    <>
      <p className={base.detalle}>Son opcionales y puedes agregarlas después. Usa fotos tuyas o con permiso.</p>
      {/* `img` a propósito: next/image no optimiza direcciones `blob:` */}
      <div className="d-flex gap-3 mb-4">
        <label className={`${estilos.subir} ${estilos.subir_logo} flex-shrink-0`}>
          <FiCamera size={20} aria-hidden="true" /> Logo
          {fotos.logo && <img src={fotos.logo} alt="Logo elegido" />}
          <input type="file" accept="image/*" className="visually-hidden" onChange={(e) => elegir(e, reemplazar("logo"), 1)} />
        </label>
        <label className={`${estilos.subir} ${estilos.subir_portada} flex-grow-1`}>
          <FiImage size={20} aria-hidden="true" /> Portada
          {fotos.portada && <img src={fotos.portada} alt="Portada elegida" />}
          <input type="file" accept="image/*" className="visually-hidden" onChange={(e) => elegir(e, reemplazar("portada"), 1)} />
        </label>
      </div>

      <h2 className={base.titulo}>Galería ({fotos.galeria.length} de {MAX_FOTOS})</h2>
      <div className={`${estilos.cuadricula} gap-2 mb-4`}>
        {fotos.galeria.map((url, i) => (
          <div key={url} className={`${estilos.miniatura} ${estilos.celda} p-0`}>
            <img src={url} alt={`Foto ${i + 1}`} />
            <button type="button" className={estilos.quitar} aria-label={`Quitar foto ${i + 1}`} onClick={() => quitar(url)}>
              <span><FiX size={14} aria-hidden="true" /></span>
            </button>
          </div>
        ))}
        {fotos.galeria.length < MAX_FOTOS && (
          <label className={`${estilos.subir} ${estilos.celda}`}>
            <FiPlus size={20} aria-hidden="true" /> Agregar
            <input
              type="file" accept="image/*" multiple className="visually-hidden"
              onChange={(e) => elegir(e, (urls) => cambiarFotos({ galeria: [...fotos.galeria, ...urls] }), MAX_FOTOS - fotos.galeria.length)}
            />
          </label>
        )}
      </div>
    </>
  );
}
