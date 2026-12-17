interface Props {
  mensaje: string;
  onReintentar: () => void;
}

/** La lista de comentarios no se pudo cargar. Lo usan las tres vistas de comentarios. */
export default function ErrorComentarios({ mensaje, onReintentar }: Props) {
  return (
    <div className="text-center py-3" role="alert">
      <p className="mb-2">{mensaje}</p>
      <button type="button" className="btn btn-tlx" onClick={onReintentar}>
        Reintentar
      </button>
    </div>
  );
}
