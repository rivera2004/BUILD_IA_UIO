import { GoogleGenAI } from "@google/genai";

const LMSTUDIO_BASE_URL =
  process.env.LMSTUDIO_BASE_URL || "http://127.0.0.1:1234/v1";
const LMSTUDIO_MODEL =
  process.env.LMSTUDIO_MODEL || "deepseek-r1-distill-qwen-7b";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const GEMINI_IMAGE_MODEL =
  process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";

const genAI = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

// --- Voz local: diccionario de ciudades LATAM con modismos ---
const CIUDADES = [
  {
    nombres: ["quito", "quiteño", "quiteña", "quiteno", "quitena"],
    etiqueta: "Quito",
    pais: "Ecuador",
    instruccion:
      "Usa tono quiteño serrano: 'ñaño/ñaña', 'mande', 'chévere', 'pues', 'arranchar', 'bestia', 'de ley'. Cálido, formal pero cercano, con orgullo por la Mitad del Mundo.",
  },
  {
    nombres: ["guayaquil", "guayaco", "guayaca", "guayaquileño", "guayaquileno"],
    etiqueta: "Guayaquil",
    pais: "Ecuador",
    instruccion:
      "Usa tono guayaco costeño: 'broder', 'man', '¡qué bestia!', 'chendo', 'full', 'ñañito', 'dale'. Energía rápida, playera, directa, con orgullo por el Malecón y Las Peñas.",
  },
  {
    nombres: ["cuenca", "cuencano", "cuencana", "cuencanos"],
    etiqueta: "Cuenca",
    pais: "Ecuador",
    instruccion:
      "Usa tono cuencano: diminutivos afectivos ('cafecito', 'guagüito', 'ñañito'), 'cari', 'guambras', 'pes'. Musical, refinado, con orgullo por la tradición y el centro histórico.",
  },
  {
    nombres: ["ambato", "ambateño", "ambateno"],
    etiqueta: "Ambato",
    pais: "Ecuador",
    instruccion:
      "Tono ambateño serrano: trabajador, orgullo por la Ciudad Jardín, Fiesta de la Fruta y las Flores, frutas frescas.",
  },
  {
    nombres: ["loja", "lojano"],
    etiqueta: "Loja",
    pais: "Ecuador",
    instruccion:
      "Tono lojano: cálido, musical, con orgullo por el café, Vilcabamba y la música tradicional.",
  },
  {
    nombres: ["manta", "manabí", "manabi", "manabita", "portoviejo"],
    etiqueta: "Manabí",
    pais: "Ecuador",
    instruccion:
      "Tono manabita costeño: 'mi llave', 'pana', referencias a encocado, ceviche, playa, calidez directa.",
  },
];

function detectarCiudad(texto) {
  if (!texto) return null;
  const lower = texto.toLowerCase();
  for (const ciudad of CIUDADES) {
    if (ciudad.nombres.some((n) => lower.includes(n))) {
      return ciudad;
    }
  }
  return null;
}

// --- Generación de texto (LM Studio u Ollama local, ambos OpenAI-compatible) ---
async function generarConLMStudio(prompt) {
  let response;
  try {
    response = await fetch(`${LMSTUDIO_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: LMSTUDIO_MODEL,
        temperature: 0.8,
        top_p: 0.9,
        max_tokens: 600,
        messages: [
          {
            role: "system",
            content:
              "Eres un experto en marketing digital para negocios locales de Latinoamerica.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });
  } catch (err) {
    const detalle = err?.cause?.code || err?.cause?.message || err.message;
    throw new Error(
      `No se pudo conectar a ${LMSTUDIO_BASE_URL} (${detalle}). Verifica que Ollama o LM Studio estén corriendo y que el modelo "${LMSTUDIO_MODEL}" exista.`
    );
  }

  if (!response.ok) {
    const detalle = await response.text();
    throw new Error(
      `Servidor local respondio ${response.status}: ${detalle || "sin detalle"}`
    );
  }

  const data = await response.json();
  const texto = data?.choices?.[0]?.message?.content;
  if (!texto || typeof texto !== "string") {
    throw new Error("Respuesta invalida del servidor local");
  }
  return texto;
}

// --- Construye el prompt de imagen (compartido entre providers) ---
function construirPromptImagen(negocio, redSocial, ciudad) {
  const lugar = ciudad ? `${ciudad.etiqueta}, ${ciudad.pais}` : "Latinoamérica";
  const formato =
    redSocial === "Instagram"
      ? "formato cuadrado 1:1 optimizado para feed de Instagram"
      : redSocial === "WhatsApp"
      ? "formato vertical tipo estado de WhatsApp"
      : "formato cuadrado para publicación de Facebook";

  return `Imagen publicitaria profesional para redes sociales de este negocio: "${negocio}".
Contexto local: ${lugar}.
Estilo: moderno, vibrante, auténtico, estética latinoamericana cálida, colores saturados, fotografía de producto o ambiente real del negocio.
${formato}.
Alta calidad, buena iluminación natural, composición atractiva.
NO incluyas texto, logos ni letreros en la imagen.`;
}

// --- Imagen con Gemini (requiere billing activado) ---
async function generarImagenGemini(prompt) {
  if (!genAI) return null;

  const response = await genAI.models.generateContent({
    model: GEMINI_IMAGE_MODEL,
    contents: prompt,
  });

  const parts = response?.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (part?.inlineData?.data) {
      return {
        base64: part.inlineData.data,
        mimeType: part.inlineData.mimeType || "image/png",
        provider: "gemini",
      };
    }
  }
  return null;
}

// --- Fallback: Pollinations (gratis, sin key, sin quota) ---
async function generarImagenPollinations(prompt) {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    prompt
  )}?width=1024&height=1024&nologo=true&model=flux&seed=${Date.now() % 100000}`;

  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) {
    throw new Error(`Pollinations respondio ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return {
    base64: buffer.toString("base64"),
    mimeType: response.headers.get("content-type") || "image/jpeg",
    provider: "pollinations",
  };
}

// --- Orquestador de imagen con fallback automático ---
async function generarImagen(negocio, redSocial, ciudad) {
  const prompt = construirPromptImagen(negocio, redSocial, ciudad);

  if (genAI) {
    try {
      const img = await generarImagenGemini(prompt);
      if (img) return img;
    } catch (err) {
      console.warn(
        `⚠️  Gemini image falló (${err.message.slice(0, 100)}). Usando Pollinations.`
      );
    }
  }

  try {
    return await generarImagenPollinations(prompt);
  } catch (err) {
    console.error("Error generando imagen (Pollinations):", err.message);
    return null;
  }
}

// --- Orquestación principal ---
export async function generarPosts(negocio, redSocial) {
  const ciudad = detectarCiudad(negocio);

  const bloqueVozLocal = ciudad
    ? `\nVOZ LOCAL DETECTADA — ${ciudad.etiqueta} (${ciudad.pais}):
${ciudad.instruccion}
Integra al menos 1 o 2 modismos locales de forma natural en cada post (sin forzar, sin caricaturizar).`
    : "";

  const prompt = `Eres un experto en marketing digital para Latinoamérica.
Genera exactamente 3 variantes de post para ${redSocial} para este negocio:
"${negocio}"
${bloqueVozLocal}

Reglas:
- Español latinoamericano, con los modismos locales indicados si aplica
- Cada post máximo 150 palabras
- Incluir emojis relevantes
- Incluir 3-5 hashtags al final (mezcla locales y genéricos)
- Tono cercano y auténtico, no corporativo
- Separar cada post con la línea: ---POST---

Responde SOLO con los 3 posts, sin explicaciones adicionales.`;

  // Texto e imagen en paralelo para acelerar la demo
  const [texto, imagen] = await Promise.all([
    generarConLMStudio(prompt),
    generarImagen(negocio, redSocial, ciudad),
  ]);

  const limpiarPost = (contenido) =>
    contenido
      .replace(/^["'`*_\s-]*POST\s*\d+\s*[:.)-]?\s*/i, "")
      .replace(/^[-\s]+|[-\s]+$/g, "")
      .trim();

  let posts = texto
    .split(/---POST---|^---+\s*$/gim)
    .map((p) => limpiarPost(p))
    .filter((p) => p.length > 0);

  if (posts.length === 1) {
    posts = texto
      .split(/\n\s*\n+/)
      .map((p) => limpiarPost(p))
      .filter((p) => p.length > 0)
      .slice(0, 3);
  }

  return {
    posts: posts.slice(0, 3),
    imagen,
    ciudad: ciudad
      ? { etiqueta: ciudad.etiqueta, pais: ciudad.pais }
      : null,
  };
}
