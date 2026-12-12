import { Router } from "express";
import { mesasRouter } from "./mesas.routes";

export const apiRouter = Router();

apiRouter.get("/status", (_req, res) => {
  res.json({
    data: {
      service: "plato-api",
      version: "0.1.0",
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

apiRouter.use("/mesas", mesasRouter);
