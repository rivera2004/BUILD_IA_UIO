import CopyButton from "./CopyButton";
import { useState } from "react";

export default function Results({ posts, imagen, ciudad }) {
  const [copiadoTodo, setCopiadoTodo] = useState(false);

  if ((!posts || posts.length === 0) && !imagen) return null;

  const copiarTodo = async () => {
    const textoCompleto = posts
      .map((post, index) => `POST ${index + 1}\n${post}`)
      .join("\n\n");

    try {
      await navigator.clipboard.writeText(textoCompleto);
      setCopiadoTodo(true);
      setTimeout(() => setCopiadoTodo(false), 2000);
    } catch {
      setCopiadoTodo(false);
    }
  };

  const imagenSrc = imagen
    ? `data:${imagen.mimeType};base64,${imagen.base64}`
    : null;

  const descargarImagen = () => {
    if (!imagenSrc) return;
    const a = document.createElement("a");
    a.href = imagenSrc;
    a.download = `localai-post-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <section className="results">
      <div className="results-head">
        <h2>Tus posts generados 🎉</h2>
        <div className="results-head-right">
          {ciudad && (
            <span className="ciudad-badge" title="Voz local detectada">
              📍 Voz {ciudad.etiqueta}
            </span>
          )}
          {posts?.length > 0 && (
            <button
              className="copy-all-btn"
              type="button"
              onClick={copiarTodo}
            >
              {copiadoTodo ? "✅ Copiado todo" : "📋 Copiar los 3"}
            </button>
          )}
        </div>
      </div>

      {imagenSrc && (
        <figure className="hero-image">
          <img src={imagenSrc} alt="Imagen generada por IA para el post" />
          <figcaption className="hero-image-caption">
            <span>🎨 Imagen generada con Gemini 2.5</span>
            <button
              className="copy-btn"
              type="button"
              onClick={descargarImagen}
            >
              ⬇️ Descargar
            </button>
          </figcaption>
        </figure>
      )}

      <div className="cards">
        {posts.map((post, i) => (
          <article className="card" key={i}>
            <div className="card-header">
              <span className="card-number">Post {i + 1}</span>
              <CopyButton texto={post} />
            </div>
            <p className="card-body">{post}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
