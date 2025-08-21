const express = require("express");
const router = express.Router();
const occ_auth = require("../clients/OCC/auth");
const getOrdersByDateRange = require("../clients/OCC/get_order");
const exportOrdersByDateRange = require("../clients/OCC/export_order");
const filterOrdersWithEDDFromFile = require("../clients/OCC/filter_orders_with_edd_from_file");

router.get("/occ/orders", async (req, res) => {
  try {
    const { start, end, limit, fields } = req.query;

    if (!start || !end) {
      return res.status(400).json({
        status: 400,
        message:
          "Informe os parâmetros 'start' e 'end' em ISO (ex: 2025-08-19T00:00:00.000Z).",
      });
    }

    const login_occ = await occ_auth();
    if (!login_occ?.access_token) throw new Error("Erro ao realizar login OCC");

    const fieldsArr =
      typeof fields === "string"
        ? fields
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    const result = await getOrdersByDateRange({
      start,
      end,
      access_token: login_occ.access_token,
      limit: Number(limit) || 250,
      fields: fieldsArr, // <<< novo
    });

    return res.status(200).json({
      status: 200,
      total: result.total,
      count: result.items.length,
      items: result.items,
    });
  } catch (error) {
    return res.status(500).json({
      status: 500,
      message: "Error on find_occ_orders routing!",
      error: error?.message || String(error),
    });
  }
});

router.get("/occ/orders/export", async (req, res) => {
  try {
    const { start, end, format, dir, limit } = req.query;
    if (!start || !end) {
      return res.status(400).json({
        status: 400,
        message:
          "Informe 'start' e 'end' em ISO (ex.: 2025-08-19T00:00:00.000Z).",
      });
    }

    const login_occ = await occ_auth();
    if (!login_occ?.access_token) throw new Error("Erro ao realizar login OCC");

    const result = await exportOrdersByDateRange({
      start,
      end,
      access_token: login_occ.access_token,
      format: format === "json" ? "json" : "ndjson",
      dir: dir || "data/occ_exports",
      limit: Number(limit) || 250,
    });

    return res.status(200).json({
      status: 200,
      message: "Export concluído",
      total: result.total,
      written: result.written,
      file: {
        relative: result.pathRelative,
        absolute: result.pathAbsolute,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: 500,
      message: "Erro ao exportar pedidos.",
      error: error?.message || String(error),
    });
  }
});

router.get("/occ/orders/edd-from-file", async (req, res) => {
  try {
    const { file, fields } = req.query;
    if (!file) {
      return res.status(400).json({
        status: 400,
        message:
          "Informe o parâmetro 'file' com o caminho relativo do arquivo (ex.: data/occ_exports/orders_...ndjson).",
      });
    }

    const fieldsArr =
      typeof fields === "string"
        ? fields
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    const result = await filterOrdersWithEDDFromFile({
      filePath: file,
      fields: fieldsArr,
    });

    return res.status(200).json({
      status: 200,
      file: result.file,
      totalInFile: result.totalInFile,
      matched: result.matched,
      items: result.items,
    });
  } catch (error) {
    return res.status(500).json({
      status: 500,
      message:
        "Erro ao filtrar pedidos com estimatedDeliveryDate a partir do arquivo.",
      error: error?.message || String(error),
    });
  }
});

module.exports = router;
