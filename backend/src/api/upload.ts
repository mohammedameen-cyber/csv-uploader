
import express from "express";
import multer from "multer";
import Papa from "papaparse";
import prisma from "../lib/prisma";
import { validateCsv } from "../utils/validateCsv";
import fs from "fs";



const router = express.Router();
const upload = multer({ dest: "uploads/" });

router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const file = fs.readFileSync(req.file.path, "utf8");
    const parsed = Papa.parse(file, { header: true });

    if (!validateCsv(parsed.meta.fields || []))
      return res.status(400).json({ message: "Invalid CSV headers" });

    const data = parsed.data
     .filter((row: any) => row.ItemName && row.SKU)
    .map((row: any) => ({
      itemName: row.ItemName,
      sku: row.SKU,
      category: row.Category,
      unit: row.Unit,
      currentStock: parseFloat(row["Current Stock"]),
      reorderLevel: parseInt(row["Reorder Level"]),
      status: row.Status
    }));

    await prisma.stock.createMany({ data });
    fs.unlinkSync(req.file.path);

    res.json({ message: "Data uploaded successfully", count: data.length });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
