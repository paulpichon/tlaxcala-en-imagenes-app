'use client';

import { useState, useRef, useEffect, useId } from 'react';
import ToastGlobal from './ToastGlobal';
import { useAuth } from '@/context/AuthContext';
import { obtenerImagenPerfilUsuario } from '@/lib/cloudinary/obtenerImagenPerfilUsuario';
import { avatarPerfilLoader } from '@/lib/cloudinary/cloudinaryLoader';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCamera, FiX } from 'react-icons/fi';
import perfil from '@/app/ui/perfil/perfil.module.css';
import { ALLOWED_MIME_TYPES, imageFileSchema, MAX_IMAGEN_BYTES, MAX_IMAGEN_MB } from '@/lib/validaciones';
import { UsuarioLogueado, ApiResponse } from '@/types/types';
import { apiPut, getUserMessage } from '@/lib/apiClient';

interface CambiarImagenModalProps {
  currentImage: string; // 👈 nueva
  show: boolean;
  onClose: () => void;
  onSuccess: (newUrl: string) => void;
}

export default function CambiarImagenModal({
  currentImage,
  show,
  onClose,
  onSuccess,
}: CambiarImagenModalProps) {
  const { fetchWithAuth, updateUser, user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const cierreTrasExito = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const idTitulo = useId();

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'danger' | 'creacion' }>({
    message: '',
  });
  const [archivo, setArchivo] = useState<File | null>(null); // foto elegida, aún sin subir
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [srcCargada, setSrcCargada] = useState<string | null>(null);

  const preview = blobUrl ?? currentImage;
  const imageLoaded = srcCargada === preview;

  // 🔹 Al abrir, cerrar o guardar (cambia currentImage) se descarta la foto elegida
  useEffect(() => {
    setArchivo(null);
    if (!show) {
      setToast({ message: '', type: undefined });
      clearTimeout(cierreTrasExito.current);
    }
  }, [show, currentImage]);

  // Vista previa local: el blob se libera al elegir otra foto, al cerrar o al desmontar
  useEffect(() => {
    if (!archivo) return;
    const url = URL.createObjectURL(archivo);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      setBlobUrl(null);
    };
  }, [archivo]);

  // Foco inicial en «Cerrar» y sin scroll del fondo; al cerrar, el foco vuelve a donde estaba
  useEffect(() => {
    if (!show) return;
    const focoPrevio = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    botonCerrar.current?.focus();
    return () => {
      document.body.style.overflow = overflowPrevio;
      focoPrevio?.focus();
    };
  }, [show]);

  // Escape cierra, salvo mientras se sube la foto
  useEffect(() => {
    if (!show || loading) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [show, loading, onClose]);

  const handleSelectImage = () => fileInputRef.current?.click();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // El archivo vive en el estado: vaciar el input permite volver a elegir el mismo
    e.target.value = '';
    if (!file) return;
    // Validar la extension de la imagen a subir
    const result = imageFileSchema.safeParse(file);
    // Si el resultado de la validacion es un tipo no permitido
    if (!result.success) {
      const errorMessage = result.error.issues[0].message;
      setToast({ message: errorMessage, type: "danger" });
      return;
    }

    // ✅ Validar tamaño (máx. 8 MB)
    if (file.size > MAX_IMAGEN_BYTES) {
      setToast({ message: `La imagen no debe superar los ${MAX_IMAGEN_MB} MB`, type: 'danger' });
      return;
    }

    // ✅ Si todo es válido, mostrar preview
    setArchivo(file);
    setToast({ message: 'Imagen lista para subir', type: 'creacion' });
  };

  const handleUpload = async () => {
    if (!archivo) {
      setToast({ message: 'Selecciona una imagen antes de continuar', type: 'danger' });
      return;
    }

    try {
      setLoading(true);
      setToast({ message: 'Subiendo imagen...', type: 'creacion' });

      const formData = new FormData();
      formData.append('img', archivo);

      const data = await apiPut<ApiResponse<{ imagen_perfil: UsuarioLogueado['imagen_perfil'] }>>(
        fetchWithAuth,
        '/api/uploads/usuarios',
        formData
      );

      const imagenPerfil = data.data.imagen_perfil;

      // ✅ Construir un UsuarioLogueado minimo para reutilizar el helper de Cloudinary
      const usuarioParcial: UsuarioLogueado = {
        ...(user ?? { uid: '', _id: '', correo: '', url: '', nombre_completo_changed_at: null, nombre_completo: { nombre: '', apellido: '' } }),
        imagen_perfil: imagenPerfil,
        nombre_completo_changed_at: user?.nombre_completo_changed_at ?? null,
      };

      // ✅ Obtener la referencia de la imagen (public_id o default) para render vía loader
      const nuevoSrc = obtenerImagenPerfilUsuario(usuarioParcial);
      onSuccess(nuevoSrc);

      // ✅ Actualizar usuario global
      updateUser({ imagen_perfil: imagenPerfil });

      setToast({ message: 'Imagen actualizada correctamente', type: 'success' });

      // 🔹 Cerrar modal después de un corto delay
      cierreTrasExito.current = setTimeout(() => {
        onClose();
      }, 1300);
    } catch (error) {
      const msg = getUserMessage(error, 'actualizar_imagen_perfil');
      console.error(msg, error);
      setToast({ message: msg, type: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-75"
          style={{ zIndex: 2000 }}
          onClick={(e) => {
            // Solo el fondo: un clic en el cuadro o en el aviso no cierra
            if (e.target === e.currentTarget && !loading) onClose();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* ✅ Toast visual */}
          {toast.message && (
            <ToastGlobal
              message={toast.message}
              type={toast.type}
              onClose={() => setToast({ message: '', type: undefined })}
            />
          )}

          <motion.div
            className={`${perfil.cambiar_foto} shadow-lg`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={idTitulo}
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.9 }}
          >
            <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
              <h2 id={idTitulo} className={`${perfil.modal_titulo} mb-0`}>Cambiar imagen de perfil</h2>
              <button
                ref={botonCerrar}
                type="button"
                className={perfil.modal_cerrar}
                onClick={onClose}
                disabled={loading}
                aria-label="Cerrar"
              >
                <FiX size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="p-4">

              {/* 🌀 Contenedor con efecto de blur en el preview */}
              <div className="d-flex flex-column align-items-center mb-3">
                <div style={{ 
                  position: 'relative', 
                  width: '150px',   // Define un tamaño fijo o responsivo
                  height: '150px',  // Debe ser igual al ancho
                  overflow: 'hidden', 
                  borderRadius: '50%', // Asegura que el contenedor sea circular
                  filter: imageLoaded ? 'none' : 'blur(10px)',
                  transition: 'filter 0.5s ease',
                }}>
                  {preview && (
                    <Image
                      key={preview}
                      src={preview}
                      loader={avatarPerfilLoader}
                      alt="Vista previa"
                      fill 
                      sizes="150px" // Ayuda a Next.js a optimizar el tamaño de carga
                      style={{ objectFit: 'cover' }} // Se recomienda usar style o una clase CSS directa
                      className="rounded-circle"
                      onLoad={() => setSrcCargada(preview)} // onLoadingComplete esta deprecado ahora es onLoad
                  />
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSelectImage}
                  className={`${perfil.btn_seleccionar_imagen} mt-3`}
                  disabled={loading}
                >
                  <FiCamera size={18} aria-hidden="true" /> Seleccionar imagen
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="d-none"
                accept={ALLOWED_MIME_TYPES.join(",")}
                onChange={handleChange}
              />

              <div className="d-flex justify-content-center gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-tlx"
                  onClick={handleUpload}
                  disabled={loading || !archivo}
                >
                  {loading ? 'Subiendo...' : 'Guardar'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
