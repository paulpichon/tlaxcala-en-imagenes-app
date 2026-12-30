'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
// Spinner de carga
import Spinner from '@/app/components/spinner';
import { loginConRegreso } from '@/lib/rutas';

interface Props {
  children: React.ReactNode;
  /** Al iniciar sesión se regresa a esta pantalla. Solo Explorar: ver `leerRegreso`. */
  regresar?: boolean;
}

export default function ProtectedRoute({ children, regresar = false }: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Solo redirige si ya terminó de cargar y no hay usuario
    if (!loading && !user) {
      if (regresar) router.replace(loginConRegreso());
      else router.push('/cuentas/login');
    }
  }, [user, loading, router, regresar]);

  // Puedes mostrar una pantalla de carga mientras se verifica
  if (loading || !user) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <Spinner />
      </div>
    );
  }

  return <>{children}</>;
}