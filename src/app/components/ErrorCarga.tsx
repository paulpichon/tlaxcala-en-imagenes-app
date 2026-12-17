interface Props {
  mensaje: string;
  onReintentar: () => void;
}

/** Una lista que no se pudo cargar (comentarios, favoritos), con opción de repetir. */
export default function ErrorCarga({ mensaje, onReintentar }: Props) {
  return (
    <div className="text-center py-3" role="alert">
      <p className="mb-2">{mensaje}</p>
      <button type="button" className="btn btn-tlx" onClick={onReintentar}>
        Reintentar
      </button>
    </div>
  );
}
