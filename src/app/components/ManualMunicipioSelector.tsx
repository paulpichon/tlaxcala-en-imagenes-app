// Selector en cascada: municipio (por _id) → localidades INEGI (por claveMunicipio)
// → colonias o barrios de la localidad, si tiene.
// El formulario sólo envía la clave de la localidad y el id de la colonia; los nombres los resuelve el backend.

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Municipio,
  DatosUbicacion,
  SeleccionColonia,
  SeleccionLocalidad,
  Localidad,
} from "@/types/types";
import {
  getMunicipios,
  getLocalidades,
  suscribirCatalogos,
  versionCatalogos,
} from "@/lib/catalogos";

// Props:
// - municipio: id (_id) del municipio seleccionado actualmente (string o null)
// - localidadClave: clave INEGI de la localidad seleccionada (string o null)
// - colonia: la elegida, o null
// - onSelect: (idMunicipio, datosUbicacion, localidad) al cambiar municipio o localidad;
//   quien lo recibe debe quitar la colonia, que era de la localidad anterior
// - onColonia: al cambiar solo la colonia
// - etiqueta: nombre visible del select de municipio (sin ella, el texto genérico)
// - opcionVacia: texto de la opción sin municipio
export default function ManualMunicipioSelector({
  municipio,
  localidadClave = null,
  colonia,
  onSelect,
  onColonia,
  etiqueta,
  opcionVacia = "No seleccionar",
}: {
  municipio: string | null;
  localidadClave?: string | null;
  colonia: SeleccionColonia | null;
  onSelect: (
    id: string | null,
    data: DatosUbicacion,
    localidad: SeleccionLocalidad | null
  ) => void;
  onColonia: (colonia: SeleccionColonia | null) => void;
  etiqueta?: string;
  opcionVacia?: string;
}) {
  const idMunicipio = useId();
  const idColonia = useId();
  const { fetchWithAuth } = useAuth();
  // Tras invalidar el catálogo, el selector abierto lo vuelve a pedir
  const version = useSyncExternalStore(suscribirCatalogos, versionCatalogos, versionCatalogos);

  // Estado para lista de municipios (cacheada en src/lib/catalogos.ts)
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [localidades, setLocalidades] = useState<Localidad[]>([]);
  const [cargandoLocalidades, setCargandoLocalidades] = useState(false);
  const [errorLocalidades, setErrorLocalidades] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    getMunicipios(fetchWithAuth)
      .then((lista) => {
        if (vigente) setMunicipios(lista);
      })
      .catch((err) => {
        console.error("Error cargando municipios:", err);
        // Si falla una recarga, se queda la lista anterior
      });
    return () => {
      vigente = false;
    };
  }, [fetchWithAuth, version]);

  // Cascada: cuando cambia el municipio seleccionado (o llega el catálogo),
  // pedir sus localidades. El guard "vigente" descarta respuestas tardías.
  useEffect(() => {
    const muni = municipio
      ? municipios.find((m) => m._id === municipio)
      : undefined;

    if (!muni) {
      setLocalidades([]);
      setCargandoLocalidades(false);
      return;
    }

    let vigente = true;
    setCargandoLocalidades(true);
    setErrorLocalidades(null);

    getLocalidades(muni.claveMunicipio, fetchWithAuth)
      .then((lista) => {
        if (vigente) setLocalidades(lista);
      })
      .catch((err) => {
        console.error("Error cargando localidades:", err);
        if (vigente) {
          setLocalidades([]);
          setErrorLocalidades("No se pudieron cargar las localidades");
        }
      })
      .finally(() => {
        if (vigente) setCargandoLocalidades(false);
      });

    return () => {
      vigente = false;
    };
  }, [municipio, municipios, fetchWithAuth, version]);

  const construirDatosUbicacion = (id: string | null): DatosUbicacion => {
    const muni = id ? municipios.find((m) => m._id === id) : undefined;
    return {
      ciudad: muni?.nombreMunicipio ?? null,
      estado: muni?.nombreEntidad ?? null,
      pais: muni ? "México" : null,
    };
  };

  const handleMunicipioChange = (id: string | null) => {
    // Al cambiar de municipio la localidad anterior queda huérfana → reset
    onSelect(id, construirDatosUbicacion(id), null);
  };

  const handleLocalidadChange = (clave: string | null) => {
    if (!municipio || !clave) {
      onSelect(municipio, construirDatosUbicacion(municipio), null);
      return;
    }
    const loc = localidades.find((l) => l.clave === clave);
    onSelect(
      municipio,
      construirDatosUbicacion(municipio),
      loc ? { clave: loc.clave, nombre: loc.nombre } : null
    );
  };

  const asentamientos =
    localidades.find((l) => l.clave === localidadClave)?.asentamientos ?? [];
  // La elegida puede faltar en el catálogo, o este no haber cargado: se ve igual,
  // para no enviar algo que no está en pantalla y poder quitarla
  const coloniaFuera =
    colonia && !asentamientos.some((a) => a.id === colonia.id) ? colonia : null;

  const handleColoniaChange = (id: string) => {
    const elegida = asentamientos.find((a) => a.id === id);
    onColonia(elegida ? { id: elegida.id, nombre: elegida.nombre } : null);
  };

  return (
    <div className="text-center">
      {etiqueta ? (
        <label htmlFor={idMunicipio} className="fw-semibold">{etiqueta}</label>
      ) : (
        <small className="text-muted">Selección de ubicación manual</small>
      )}

      <div className="row g-2 mt-1">
        <div className="col-12 col-sm-6">
          <select
            className="form-select"
            id={idMunicipio}
            aria-label={etiqueta ? undefined : "Seleccionar municipio"}
            value={municipio || ""}
            onChange={({ target }) => handleMunicipioChange(target.value || null)}
          >
            <option value="">{opcionVacia}</option>
            {municipios.map((m) => (
              <option key={m._id} value={m._id}>
                {m.nombreMunicipio}
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-sm-6">
          <select
            className="form-select"
            aria-label="Seleccionar localidad"
            value={localidadClave || ""}
            disabled={!municipio || cargandoLocalidades}
            onChange={({ target }) =>
              handleLocalidadChange(target.value || null)
            }
          >
            <option value="">Sin localidad</option>
            {localidades.map((l) => (
              <option key={l.clave} value={l.clave}>
                {l.nombre}
              </option>
            ))}
          </select>
        </div>

        {localidadClave && (asentamientos.length > 0 || coloniaFuera) && (
          <div className="col-12">
            <label htmlFor={idColonia} className="fw-semibold">
              Colonia o barrio <small className="text-muted">(opcional)</small>
            </label>
            <select
              className="form-select"
              id={idColonia}
              aria-describedby={`${idColonia}-ayuda`}
              value={colonia?.id ?? ""}
              onChange={({ target }) => handleColoniaChange(target.value)}
            >
              <option value="">Sin colonia o barrio</option>
              {coloniaFuera && <option value={coloniaFuera.id}>{coloniaFuera.nombre}</option>}
              {asentamientos.map((a) => (
                <option key={a.id} value={a.id}>
                  {/* Dos pueden llamarse igual; el tipo «otro» no aclara nada */}
                  {a.tipo === "otro" ? a.nombre : `${a.nombre} (${a.tipo})`}
                </option>
              ))}
            </select>
            <small id={`${idColonia}-ayuda`} className="text-muted">
              Se verá en tu publicación
            </small>
          </div>
        )}
      </div>

      {cargandoLocalidades && (
        <div className="small text-muted mt-1">Cargando localidades…</div>
      )}
      {errorLocalidades && (
        <div className="small text-danger mt-1">{errorLocalidades}</div>
      )}
    </div>
  );
}
