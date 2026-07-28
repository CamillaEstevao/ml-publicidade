import "dotenv/config";
import express from "express";
import cors from "cors";

import publicidadeRoutes from "./routes/publicidadeRoutes.js";

const app = express();
const port = process.env.PORT || 3001;

const origensPermitidas = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.disable("x-powered-by");

app.use(
  cors({
    origin(origin, callback) {
      /*
       * Permite requisições sem origin, como:
       * navegador acessando a rota diretamente,
       * Postman, Vercel e verificações internas.
       */
      if (!origin) {
        return callback(null, true);
      }

      if (origensPermitidas.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error(`Origem não permitida pelo CORS: ${origin}`)
      );
    },

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

app.use(express.json());

app.get("/", (request, response) => {
  response.json({
    status: "online",
    projeto: "ML Publicidade API",
    ambiente:
      process.env.NODE_ENV || "development",
  });
});

app.get("/api/status", (request, response) => {
  response.json({
    status: "online",
    projeto: "ML Publicidade",
    dataHora: new Date().toISOString(),
  });
});

app.use(
  "/api/publicidade",
  publicidadeRoutes
);

app.use((request, response) => {
  response.status(404).json({
    erro: "Rota não encontrada.",
    rota: request.originalUrl,
  });
});

app.use(
  (error, request, response, next) => {
    console.error(error);

    if (
      error.message?.startsWith(
        "Origem não permitida pelo CORS"
      )
    ) {
      return response.status(403).json({
        erro: error.message,
      });
    }

    return response
      .status(error.status || 500)
      .json({
        erro:
          error.message ||
          "Erro interno do servidor.",
      });
  }
);

app.listen(port, () => {
  console.log(
    `Servidor executando em http://localhost:${port}`
  );
});

export default app;