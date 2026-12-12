"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import styles from "../ui/Home.module.css";
import FooterMain from "./FooterMain";
import iconoTlaxapp from "@/../public/assets/icono-tlaxapp-blanco.png";
import { FaFacebook, FaInstagram } from "react-icons/fa";
import { registerEarlyAccess } from "@/lib/early-access";
import {
  CIERRE_ACCESO_ANTICIPADO_MS,
  accesoAnticipadoCerrado,
} from "@/lib/cierre-acceso-anticipado";

// Tope de setTimeout (~24.8 días): con un retraso mayor el navegador lo dispara de inmediato.
const MAX_TIMEOUT_MS = 2_147_483_647;

interface Props {
  /** Calculado en el servidor en cada petición: tras el cierre no se ve el formulario ni un instante. */
  cerradoInicial: boolean;
}

export default function LandingAccesoAnticipado({ cerradoInicial }: Props) {
  const [cerrado, setCerrado] = useState(cerradoInicial);

  // Si la página quedó abierta a medianoche, pasa sola al agradecimiento.
  useEffect(() => {
    if (cerrado) return;
    const revisar = () => {
      if (accesoAnticipadoCerrado()) setCerrado(true);
    };
    const restante = CIERRE_ACCESO_ANTICIPADO_MS - Date.now() + 1;
    const timer =
      restante <= MAX_TIMEOUT_MS ? setTimeout(revisar, Math.max(0, restante)) : null;
    // Las pestañas en segundo plano retrasan los timers: revisar también al volver.
    document.addEventListener("visibilitychange", revisar);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, [cerrado]);

  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [inputError, setInputError] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error" | "duplicate" | "blocked"
  >("idle");

  const BLOCKED_KEY = "earlyAccessBlockedUntil";
  const blockTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(BLOCKED_KEY);
    if (stored) {
      const until = parseInt(stored, 10);
      if (Date.now() < until) {
        setStatus("blocked");
        setMessage("Demasiados intentos. Intenta más tarde.");
      } else {
        localStorage.removeItem(BLOCKED_KEY);
      }
    }

    return () => {
      if (blockTimeoutRef.current) clearTimeout(blockTimeoutRef.current);
    };
  }, []);

  const handleChange = (value: string) => {
    setInput(value);
  
    if (value.includes("@") && !isValidEmail(value)) {
      setInputError("Correo inválido");
    } else {
      setInputError("");
    }
  };

  const isValidEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  const handleSubmit = async () => {
    if (!input) return;

    // El backend sigue aceptando registros tras el cierre: se corta aquí.
    if (accesoAnticipadoCerrado()) {
      setCerrado(true);
      return;
    }

    const looksLikeEmail = input.includes("@");

    if (looksLikeEmail && !isValidEmail(input)) {
      setStatus("error");
      setMessage("Por favor ingresa un correo válido");
      return;
    }

    setStatus("loading");
    setMessage("");

    const result = await registerEarlyAccess(input);

    if (!result.ok) {
      const { error } = result;

      switch (error.code) {
        case "VALIDATION_FAILED": {
          const fieldMsg = error.errors[0]?.message;
          setInputError(fieldMsg ?? error.detail);
          setStatus("error");
          break;
        }
        case "CONFLICT":
          setStatus("duplicate");
          setMessage(error.detail);
          setInput("");
          break;
        case "EARLY_ACCESS_BLOCKED": {
          const until = Date.now() + 10 * 60 * 1000;
          localStorage.setItem(BLOCKED_KEY, String(until));
          blockTimeoutRef.current = setTimeout(() => {
            localStorage.removeItem(BLOCKED_KEY);
            blockTimeoutRef.current = null;
            setStatus("idle");
            setMessage("");
          }, 10 * 60 * 1000);
          setStatus("blocked");
          setMessage(error.detail);
          break;
        }
        default:
          setStatus("error");
          setMessage("Ocurrió un error inesperado. Intenta más tarde.");
      }
      return;
    }

    setStatus("success");
    setMessage(result.data.msg);
    setInput("");
  };

  return (
    <main className={styles.wrapper} role="main">
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <Image
            src={iconoTlaxapp}
            alt="TlaxApp, la red social de Tlaxcala"
            width={200}
            height={200}
            priority
            className={cerrado ? `${styles.icono} ${styles.iconoCierre}` : styles.icono}
          />

          <h1 className={styles.title}>TlaxApp</h1>

          <p className={cerrado ? `${styles.subtitle} ${styles.subtitleCierre}` : styles.subtitle}>
            La red social de Tlaxcala.
          </p>

          {cerrado ? (
            <MensajeCierre />
          ) : (
          <>
          <p className={styles.subtitle}>
            TlaxApp está creciendo. Actualmente funciona con acceso anticipado por invitación, con apertura progresiva al público. Únete a la lista para ser de los primeros.
          </p>

          {/* INPUT */}
          <div className={styles.inputContainer}>
            <input
              type="text"
              placeholder="Tu correo o usuario de Instagram"
              value={input}
              onChange={(e) => handleChange(e.target.value)}
              readOnly={status === "blocked"}
              maxLength={120}
              className={styles.input}
            />

              {inputError && <span className={styles.inputError}>{inputError}</span>}

            <button
              onClick={handleSubmit}
              disabled={status === "loading" || status === "blocked"}
              className={styles.button}
            >
              {status === "loading"
                ? "Enviando..."
                : status === "blocked"
                  ? "Bloqueado temporalmente"
                  : "Quiero acceso anticipado"}
            </button>
          </div>
                {/* Agregados ahora */}
          {/* MENSAJES */}
          {status === "success" && (
            <p className={`${styles.feedback} ${styles.success}`}>
              ✅ {message}
            </p>
          )}

          {status === "duplicate" && (
            <p className={`${styles.feedback} ${styles.warning}`}>
              ⚠️ {message}
            </p>
          )}

          {status === "blocked" && (
            <p className={`${styles.feedback} ${styles.error}`}>
              ⏳ {message}
            </p>
          )}

          {status === "error" && (
            <p className={`${styles.feedback} ${styles.error}`}>
              ❌ {message}
            </p>
          )}
          </>
          )}
        </div>
      </section>

      <FooterMain />
    </main>
  );
}

const INSTAGRAM_URL = "https://www.instagram.com/tlaxapp";
const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61572077195437";

/** Agradecimiento que reemplaza al formulario desde el cierre hasta la apertura al público. */
function MensajeCierre() {
  return (
    <section aria-labelledby="titulo-cierre">
      <h2 id="titulo-cierre" className={styles.cierreTitulo}>
        Acceso anticipado finalizado
      </h2>

      <p className={styles.cierreDestacado}>¡Gracias por ser parte del comienzo!</p>
      <p className={styles.cierreTexto}>
        Gracias a todas las personas que se registraron y, especialmente, a quienes ya
        comenzaron a compartir sus fotografías, lugares favoritos y experiencias de Tlaxcala.
        Cada aportación nos ayudó a dar los primeros pasos de esta comunidad.
      </p>

      <p className={styles.cierreDestacado}>¡Pero esto apenas comienza!</p>
      <p className={styles.cierreTexto}>
        Estamos preparando la apertura de TlaxApp al público. Muy pronto, más personas podrán
        unirse, descubrir nuevos lugares y compartir sus propias experiencias.
      </p>

      <div className={styles.cierreAcciones}>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.button} ${styles.cierreBoton}`}
        >
          <FaInstagram aria-hidden="true" />
          Síguenos en Instagram
        </a>
        <a
          href={FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.cierreBoton} ${styles.cierreBotonSecundario}`}
        >
          <FaFacebook aria-hidden="true" />
          Síguenos en Facebook
        </a>
      </div>

      <p className={styles.cierreFirma}>TlaxApp · Descubre y comparte Tlaxcala</p>
    </section>
  );
}
