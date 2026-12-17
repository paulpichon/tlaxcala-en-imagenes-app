"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import favoritoStyles from "../../ui/favoritos/Favorito.module.css";
import { Favorito, ApiResponsePaginado } from "@/types/types";
import Spinner from "../spinner";
import FavoritoButton from "../FavoritoButton";
import { gridLoader } from "@/lib/cloudinary/cloudinaryLoader";
import { useFavorito } from "@/context/FavoritoContext";
import { apiGet, getUserMessage } from "@/lib/apiClient";
import ErrorCarga from "../ErrorCarga";
import { FiHeart } from "react-icons/fi";

export default function Favoritos() {
  const { fetchWithAuth } = useAuth();
  const { favoritosMap } = useFavorito();
  const [favoritos, setFavoritos] = useState<Favorito[]>([]);
  const [loading, setLoading] = useState(true);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const obtenerFavoritos = useCallback(
    async (url?: string) => {
      try {
        setLoading(true);
        setError(null);
        const endpoint =
          url || '/api/favoritos';

        const data = await apiGet<ApiResponsePaginado<Favorito>>(fetchWithAuth, endpoint);

        setFavoritos((prev) => {
          const nuevos = data.data.filter(
            (nuevo) => !prev.some((existente) => existente._id === nuevo._id)
          );
          return [...prev, ...nuevos];
        });

        setNext(data.pagination.next);
      } catch (error) {
        const msg = getUserMessage(error, "cargar_favoritos");
        console.error(msg, error);
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [fetchWithAuth]
  );

  useEffect(() => {
    obtenerFavoritos();
  }, [obtenerFavoritos]);

  // ✅ Cuando se quita un favorito, eliminarlo del grid
  const handleRemoveFavorito = (posteoId: string) => {
    setFavoritos((prev) => prev.filter((fav) => fav.posteoId._id !== posteoId));
  };

  const cargarMas = () => {
    if (next) obtenerFavoritos(next);
  };

  if (loading && favoritos.length === 0)
    return (
      <div className="d-flex justify-content-center py-5">
        <Spinner />
      </div>
    );

  if (error && favoritos.length === 0)
    return (
      <div className="px-3 pt-5">
        <ErrorCarga mensaje={error} onReintentar={() => obtenerFavoritos()} />
      </div>
    );

  // Con `next` quedan más por cargar, aunque se hayan quitado todos los visibles
  if (!favoritos.length && !next)
    return (
      <div className="text-center mt-5 px-3">
        <FiHeart size={40} style={{ color: "var(--tlx-beige)" }} aria-hidden="true" />
        <p className="mt-3">Aún no tienes favoritos guardados.</p>
      </div>
    );

  return (
    <div className="bg-light flex-grow-1 pb-5 pb-md-0">
      <main>
        <header className="bg-white border-bottom shadow-sm">
          <div className="container">
            <h1 className="h4 mb-0 fw-bold text-center py-3">Favoritos</h1>
          </div>
        </header>

        <div className="container-fluid py-4">
          <div className="d-flex flex-column gap-3">
              <div className="row g-3">
                {favoritos.map((fav) => {
                  const esFavorito = favoritosMap[fav.posteoId._id] ?? true;
                  return (
                    <div key={fav._id} className="col-6 col-md-4 col-lg-3">
                      <div
                        className="position-relative"
                      >
                        {/* Imagen */}
                        <Link
                          href={`/posteo/${fav.posteoId._id}`}
                          title={`Ver posteo de ${fav.autorId.nombre_completo.nombre} ${fav.autorId.nombre_completo.apellido}`}
                        >
                          <Image
                            src={fav.posteoId.public_id}
                            loader={gridLoader}
                            alt={`Favorito de ${fav.autorId.nombre_completo.nombre}`}
                            width={400}
                            height={400}
                            className="img-fluid rounded-3"
                            // style={{ objectFit: "cover", width: "100%", height: "100%" }}
                          />
                        </Link>

                        {/* 🔸 Botón abajo a la derecha */}
                        <div
                          className="position-absolute bottom-0 end-0 m-1"
                          style={{ zIndex: 5 }}
                        >
                          <FavoritoButton
                            posteoId={fav.posteoId._id}
                            autorId={fav.autorId._id}
                            initialFavorito={esFavorito}
                            iconOnly
                            className="btn p-1"
                            onRemoved={handleRemoveFavorito}
                          />
                        </div>


                        {/* Información del autor */}
                        <div className="position-absolute bottom-0 start-0 p-2 text-white bg-dark bg-opacity-50 rounded-bottom w-100">
                          <Link
                            href={`/${fav.autorId.url}`}
                            className="text-white text-decoration-none"
                            title={`Ver perfil de ${fav.autorId.nombre_completo.nombre} ${fav.autorId.nombre_completo.apellido}`}
                          >
                            <small>
                              {fav.autorId.nombre_completo.nombre}{" "}
                              {fav.autorId.nombre_completo.apellido}
                            </small>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
        {error ? (
          <div className="px-3 pb-4">
            <ErrorCarga mensaje={error} onReintentar={cargarMas} />
          </div>
        ) : next && (
          <div className="text-center pb-4">
            <button
              type="button"
              onClick={cargarMas}
              disabled={loading}
              className={favoritoStyles.btnCargarMas}
            >
              {loading ? <Spinner size="20px" /> : "Cargar más"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
