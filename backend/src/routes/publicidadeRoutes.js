import { Router } from "express";

import {
  buscarAnunciosPorCampanha,
  buscarCampanhas,
  buscarResumo,
} from "../controllers/publicidadeController.js";

const router = Router();

router.get("/resumo", buscarResumo);

router.get("/campanhas", buscarCampanhas);

router.get(
  "/campanhas/:campaignId/anuncios",
  buscarAnunciosPorCampanha
);

export default router;