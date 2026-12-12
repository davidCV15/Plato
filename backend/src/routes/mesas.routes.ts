import { Router } from "express";
import { HttpError } from "../lib/http-error";
import { mesas } from "../data/mesas";
import { mesaEstadoSchema } from "@plato/shared";

export const mesasRouter = Router();

mesasRouter.get("/", (req, res) => {
  const estado = mesaEstadoSchema.optional().safeParse(req.query.estado);

  if (!estado.success) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      "El filtro 'estado' no es válido.",
      estado.error.issues,
    );
  }

  const resultado = estado.data ? mesas.filter((mesa) => mesa.estado === estado.data) : mesas;

  res.json({
    data: resultado,
    meta: { total: resultado.length, source: "memory" },
  });
});

mesasRouter.get("/:id", (req, res) => {
  const mesa = mesas.find((item) => item.id === req.params.id);

  if (!mesa) {
    throw new HttpError(404, "MESA_NOT_FOUND", `No existe la mesa '${req.params.id}'.`);
  }

  res.json({ data: mesa });
});
