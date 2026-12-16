// components/perfil/EditarPerfil/EditarPerfil.tsx
'use client';

import { useEditarPerfil } from '../hooks/useEditarPerfil';
import ToastGlobal from './ToastGlobal';
import PerfilHeader from './configuracion/editar-perfil/PerfilHeader';
import PerfilForm from './configuracion/editar-perfil/PerfilForm';
import CambiarImagenModal from './CambiarImagenModal';
import PantallaConfiguracion from './configuracion/PantallaConfiguracion';

export default function EditarPerfil() {
  const {
    user,
    formData,
    errors,
    municipios,
    imagenPerfil,
    showModal,
    loading,
    toast,
    setToast,
    setShowModal,
    setImagenPerfil,
    handleChange,
    handleSubmit,
    estadoCooldown,
    submitDeshabilitado,
    nombreCambio,
  } = useEditarPerfil();

  return (
    <>
      {toast.message && (
        <ToastGlobal message={toast.message} type={toast.type} duration={toast.duration} actions={toast.actions} onClose={() => setToast({ message: '' })} />
      )}

      <PantallaConfiguracion titulo="Editar perfil">
        <div className="text-center">
          <PerfilHeader url={formData.url} imagenPerfil={imagenPerfil} onCambiarFoto={() => setShowModal(true)} />
          <PerfilForm
            formData={formData}
            errors={errors}
            municipios={municipios}
            loading={loading}
            handleChange={handleChange}
            handleSubmit={handleSubmit}
            estadoCooldown={estadoCooldown}
            submitDeshabilitado={submitDeshabilitado}
            nombreCambio={nombreCambio}
          />
        </div>
      </PantallaConfiguracion>

      {user && (
        // Cualquier PROP que se necesite agregar o quitar, tambien debe de revisarse en el archivo InformacionUsuarioPerfil.tsx ya que es el que llama a este modal y se le pasan los props
        <CambiarImagenModal
          currentImage={imagenPerfil}
          show={showModal}
          onClose={() => setShowModal(false)}
          onSuccess={(newUrl) => setImagenPerfil(newUrl)}
        />
      )}
    </>
  );
}
