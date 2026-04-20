import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { generarPosts } from "./gemini.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// --- API Route ---
app.post("/api/generate", async (req, res) => {
  const { negocio, redSocial } = req.body;

  // Validación de entrada
  if (!negocio || !redSocial) {
    return res.status(400).json({
      error: "Faltan campos requeridos: negocio y redSocial",
    });
  }

  const redesValidas = ["Instagram", "WhatsApp", "Facebook"];
  if (!redesValidas.includes(redSocial)) {
    return res.status(400).json({
      error: "Red social no válida. Usa: Instagram, WhatsApp o Facebook",
    });
  }

  try {
    const resultado = await generarPosts(negocio, redSocial);
    res.json(resultado);
  } catch (error) {
    console.error("Error al generar posts:", error.message);
    res.status(500).json({
      error: "Error al generar los posts. Intenta de nuevo.",
    });
  }
});

// --- Servir frontend en producción ---
import fs from "fs";
const clientDist = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

// --- Iniciar servidor ---
app.listen(PORT, () => {
  console.log(`✅ Servidor LocalAI corriendo en http://localhost:${PORT}`);
  console.log(
    `   LLM local:     ${process.env.LMSTUDIO_BASE_URL || "http://127.0.0.1:1234/v1"} (modelo: ${process.env.LMSTUDIO_MODEL || "deepseek-r1-distill-qwen-7b"})`
  );
  console.log(
    `   Gemini image:  ${process.env.GEMINI_API_KEY ? "key presente" : "sin key"} | fallback: Pollinations (siempre disponible)`
  );
});
