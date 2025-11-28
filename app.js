// app.js
require("dotenv").config();
const fs = require("fs");
const express = require("express");
const { Pool } = require("pg");
const { parseCsvStream } = require("./csvparser");
const { rowToObject, buildDbPayload, ageBucket } = require("./helpers");

const app = express();

// PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// ENV variables
const CSV_PATH = process.env.CSV_INPUT_PATH;
const BATCH_SIZE = Number(process.env.BATCH_SIZE) || 1000;

// Insert batch of rows
async function insertBatch(batch) {
  if (!batch.length) return;

  const values = [];
  const rowsText = batch
    .map((r, i) => {
      const base = i * 4;

      values.push(r.name);
      values.push(r.age);
      values.push(JSON.stringify(r.address || null));
      values.push(JSON.stringify(r.additional_info || null));

      return `($${base + 1}, $${base + 2}, $${base + 3}::jsonb, $${base + 4}::jsonb)`;
    })
    .join(",");

  const sql = `
    INSERT INTO public.users ("name", age, address, additional_info)
    VALUES ${rowsText}
  `;

  await pool.query(sql, values);
  console.log(`Inserted batch of ${batch.length} rows`);
}

app.post("/import", async (req, res) => {
  try {
    if (!fs.existsSync(CSV_PATH)) {
      return res.status(400).json({ error: "CSV file not found!" });
    }

    console.log("Starting CSV import...");

    const stream = fs.createReadStream(CSV_PATH, { encoding: "utf8" });
    const parser = parseCsvStream(stream);

    let batch = [];
    let totalInserted = 0;

    // Age group counters
    const counts = {
      lt20: 0,
      "20_40": 0,
      "40_60": 0,
      gt60: 0,
    };

    for await (const rowArr of parser) {
      const headers = parseCsvStream.headers;

      // --- Skip empty or blank lines ---
      if (
        !rowArr ||
        rowArr.length === 0 ||
        (rowArr.length === 1 && rowArr[0].trim() === "")
      ) {
        continue;
      }

      const nestedObj = rowToObject(headers, rowArr);
      const payload = buildDbPayload(nestedObj);

      // Validate required fields
      if (!payload.name || !payload.age || isNaN(payload.age)) {
        console.log("Skipping invalid row:", rowArr);
        continue;
      }

      // Age bucket count
      const bucket = ageBucket(payload.age);
      if (counts[bucket] !== undefined) {
        counts[bucket]++;
      }

      batch.push(payload);

      if (batch.length >= BATCH_SIZE) {
        await insertBatch(batch);
        totalInserted += batch.length;
        batch = [];
      }
    }

    // Insert remaining batch
    if (batch.length) {
      await insertBatch(batch);
      totalInserted += batch.length;
    }

    // Final age distribution
    const distribution = {
      "< 20": Math.round((counts.lt20 / totalInserted) * 100),
      "20 to 40": Math.round((counts["20_40"] / totalInserted) * 100),
      "40 to 60": Math.round((counts["40_60"] / totalInserted) * 100),
      "> 60": Math.round((counts.gt60 / totalInserted) * 100),
    };

    // Print distribution EXACTLY like assignment
    console.log("Age-Group   % Distribution");
    console.log(`< 20        ${distribution["< 20"]}`);
    console.log(`20 to 40    ${distribution["20 to 40"]}`);
    console.log(`40 to 60    ${distribution["40 to 60"]}`);
    console.log(`> 60        ${distribution["> 60"]}`);

    res.json({
      inserted: totalInserted,
      distribution,
    });
  } catch (error) {
    console.error("Import failed:", error);
    res.status(500).json({
      error: "Import failed",
      details: error.message,
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
