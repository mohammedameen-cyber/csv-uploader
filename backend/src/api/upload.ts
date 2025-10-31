import express from "express";
import multer from "multer";
import Papa from "papaparse";
import prisma from "../lib/prisma";
import fs from "fs";
import crypto from "crypto";

interface StockRow {
  ItemName: string;
  SKU: string;
  Category: string;
  Unit: string;
  "Current Stock": number;
  "Reorder Level": number;
  Status: string;
}

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// ✅ Helper function — Compute SHA-256 hash for uploaded file
const computeFileHash = (filePath: string): string => {
  const fileBuffer = fs.readFileSync(filePath);
  const hashSum = crypto.createHash("sha256");
  hashSum.update(fileBuffer);
  return hashSum.digest("hex");
};

router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "No file uploaded" });

    // ✅ Step 1 — Prevent duplicate file uploads
    const fileHash = computeFileHash(req.file.path);
    const existingFile = await prisma.uploadedFile.findUnique({
      where: { fileHash },
    });

    if (existingFile) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        message: "This file has already been uploaded.",
      });
    }

    // ✅ Step 2 — Parse CSV file
    const file = fs.readFileSync(req.file.path, "utf8");
    const parsed = Papa.parse<StockRow>(file, { header: true });

    // ✅ Step 3 — Filter + Clean valid rows
    const data = parsed.data
      .filter((row: StockRow) => row.ItemName && row.SKU)
      .map((row: StockRow) => ({
        itemName: row.ItemName.trim(),
        sku: row.SKU.trim(),
        category: row.Category.trim(),
        unit: row.Unit.trim(),
        currentStock: Number(row["Current Stock"]),
        reorderLevel: Number(row["Reorder Level"]),
        status: row.Status.trim(),
      }));

    // ✅ Step 4 — Insert only new records (prevent duplicates via SKU)
    const createResult = await prisma.stock.createMany({
      data,
      skipDuplicates: true, // prevents inserting same SKU twice
    });

    const addedCount = createResult.count;
    const skippedCount = data.length - addedCount;

    // ✅ Step 5 — Record uploaded file metadata
    await prisma.uploadedFile.create({
      data: {
        filename: req.file.originalname,
        fileHash,
        uploadedAt: new Date(),
      },
    });

    // ✅ Step 6 — Clean up uploaded file from local folder
    fs.unlinkSync(req.file.path);

    // ✅ Step 7 — Send response to frontend
    res.json({
      message: `✅ ${addedCount} new records added successfully! (${skippedCount} duplicates skipped)`,
      addedCount,
      skippedCount,
    });
  } catch (err: any) {
    console.error("❌ Upload Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
