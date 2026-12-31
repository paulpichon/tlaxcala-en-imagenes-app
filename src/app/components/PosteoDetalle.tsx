'use client';

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";

import { Posteo } from "@/types/types";
import { useAuth } from "@/context/AuthContext";
import Spinner from "./spinner";
import PosteoCard from "./PosteoCard";
import { notFound } from "next/navigation";
import Link from "next/link";
import { isNotFound, isValidationFailed, isUnauthorized, getUserMessage } from "@/lib/apiClient";
import { obtenerPosteo } from "@/lib/posteosApi";
import { FiLock } from "react-icons/fi";

export default function PosteoDetalle() {
  const params = useParams() as { idposteo?: string } | null;
  const id = params?.idposteo ?? "";
  const { fetchWithAuth, user } = useAuth();
  // Solo la cuenta: `user` cambia en cada `refrescarUsuario()` y volvería a pedir la publicación
  const uid = user?.uid;
  
  const [post, setPost] = useState<Posteo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotFoundError, setIsNotFoundError] = useState<boolean>(false);
  const [isAuthRequired, setIsAuthRequired] = useState<boolean>(false);

  const fetchPost = useCallback(async () => {
    if (!id) {
      setError("ID del post no proporcionado.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setIsNotFoundError(false);
    setIsAuthRequired(false);

    try {
      const { posteo, isFollowing, isFavorito } = await obtenerPosteo(fetchWithAuth, id, Boolean(uid));

      posteo.isFollowing = isFollowing ?? false;
      posteo.isFavorito = isFavorito ?? false;
      posteo.hasLiked = posteo.hasLiked ?? false;

      setPost(posteo);
    } catch (err) {
      if (isUnauthorized(err)) {
        // 401 AUTHENTICATION_ERROR: el posteo es 'perfil' y no hay sesión.
        // No es un error fatal; exige iniciar sesión para verlo.
        console.warn("Posteo restringido, requiere sesión:", id);
        setIsAuthRequired(true);
      } else if (isNotFound(err) || isValidationFailed(err)) {
        console.warn("Posteo no encontrado:", id);
        setIsNotFoundError(true);
      } else {
        const msg = getUserMessage(err, 'cargar_publicaciones');
        console.error(msg, err);
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [id, fetchWithAuth, uid]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  if (loading) return <div className="d-flex justify-content-center align-items-center vh-100"><Spinner /></div>
  if (isNotFoundError) return notFound();
  if (isAuthRequired)
    return (
      <div className="d-flex flex-column align-items-center justify-content-center text-center px-4 mt-5">
        <FiLock size={40} style={{ color: "var(--tlx-beige)" }} />
        <h5 className="mt-3 mb-1">Inicia sesión para ver este posteo</h5>
        <p className="text-muted small mb-3">
          Este posteo está configurado como "Solo perfil" y solo puede verse dentro de TlaxApp con una sesión iniciada.
        </p>
        <Link
          href="/cuentas/login"
          style={{
            backgroundColor: "var(--tlx-beige)",
            border: "2px solid var(--tlx-beige)",
            color: "var(--tlx-cafe)",
            borderRadius: "999px",
            padding: "0.4rem 1.4rem",
            fontWeight: 600,
            textDecoration: "none",
            transition: "all 0.3s ease",
          }}
        >
          Ir a login
        </Link>
      </div>
    );
  if (error) return <p className="text-center mt-5 text-danger">{error}</p>;
  if (!post) return <p className="text-center mt-5">No se pudo cargar la publicación.</p>;

  return (
    <PosteoCard
        post={post}
        isDetail={true}
    />
  );
}
