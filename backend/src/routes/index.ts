import { Router } from "express";
import { mesasRouter } from "./mesas.routes";
import { authRouter } from "./auth.routes";
import { categoriasRouter } from "./categorias.routes";
import { productosRouter } from "./productos.routes";
import { pedidosRouter } from "./pedidos.routes";
import { pagosRouter } from "./pagos.routes";
import { cajasRouter } from "./cajas.routes";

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

apiRouter.use("/auth", authRouter);
apiRouter.use("/mesas", mesasRouter);
apiRouter.use("/categorias", categoriasRouter);
apiRouter.use("/productos", productosRouter);
apiRouter.use("/pedidos", pedidosRouter);
apiRouter.use("/pagos", pagosRouter);
apiRouter.use("/cajas", cajasRouter);
