"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FiClock } from "react-icons/fi";
import {
  EMOJI_CATEGORIES,
  getRecientes,
  type EmojiCategory,
} from "@/app/lib/emoji";
import styles from "../ui/EmojiPicker.module.css";

const ICONO_CATEGORIA: Record<string, string> = {
  frecuentes: "⭐",
  gestos: "👍",
  corazones: "❤️",
  animales: "🐶",
  comida: "🍎",
  actividades: "⚽",
  objetos: "💡",
  simbolos: "🏳️",
};

// Con menos, «Recientes» se ve casi vacío: se empieza en «Frecuentes»
const MIN_RECIENTES = 8;

interface EmojiPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (emoji: string) => void;
}

export default function EmojiPicker({
  open,
  onClose,
  onSelect,
}: EmojiPickerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [activeSlug, setActiveSlug] = useState("frecuentes");
  const [recientes, setRecientes] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      const rec = getRecientes();
      setRecientes(rec);
      setActiveSlug(rec.length >= MIN_RECIENTES ? "recientes" : "frecuentes");
    }
  }, [open]);

  // En la página de una publicación se abre bajo el campo, a veces fuera de la vista
  useEffect(() => {
    if (open) wrapperRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // `ImageModal` escucha en `window`: se cierra solo el selector
      onClose();
    };

    const handleClickOutside = (e: MouseEvent) => {
      // El botón que lo abre ya lo cierra con su clic: cerrarlo aquí lo reabriría
      if ((e.target as Element).closest("[data-abre-emojis]")) return;
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose]);

  const categories: EmojiCategory[] = useMemo(() => {
    const cats = [...EMOJI_CATEGORIES];
    if (recientes.length > 0) {
      cats.unshift({ slug: "recientes", label: "Recientes", emojis: recientes });
    }
    return cats;
  }, [recientes]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === activeSlug) ?? categories[0],
    [categories, activeSlug]
  );

  if (!open || !activeCategory) return null;

  return (
    <div
      ref={wrapperRef}
      className={styles.panel}
      role="dialog"
      aria-label="Selector de emojis"
    >
      <div className={styles.tabs}>
        {categories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            className={`${styles.tab} ${
              cat.slug === activeSlug ? styles.tabActive : ""
            }`}
            onClick={() => setActiveSlug(cat.slug)}
            title={cat.label}
            aria-label={cat.label}
            aria-pressed={cat.slug === activeSlug}
          >
            {cat.slug === "recientes" ? <FiClock size={16} aria-hidden="true" /> : ICONO_CATEGORIA[cat.slug] ?? "😀"}
          </button>
        ))}
      </div>

      <div className={styles.grid}>
        {Array.from(new Set(activeCategory.emojis)).map((emoji) => (
          <button
            key={`${activeCategory.slug}-${emoji}`}
            type="button"
            className={styles.emojiBtn}
            onClick={() => onSelect(emoji)}
            aria-label={`Emoji ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
