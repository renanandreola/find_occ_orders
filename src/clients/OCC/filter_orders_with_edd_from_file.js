const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const readline = require("readline");

function parseJsonSafe(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

function isNonEmpty(val) {
  return val !== undefined && val !== null && String(val).trim() !== "";
}

function project(obj, fields) {
  if (!fields?.length) return obj;
  const out = {};
  for (const f of fields) {
    if (Object.prototype.hasOwnProperty.call(obj, f)) out[f] = obj[f];
  }
  return out;
}

function findEstimatedDeliveryDateMatches(obj, basePath = "") {
  const matches = [];

  function walk(node, currentPath) {
    if (node === null || node === undefined) return;

    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${currentPath}[${idx}]`));
      return;
    }

    if (typeof node === "object") {
      for (const [key, val] of Object.entries(node)) {
        const nextPath = currentPath ? `${currentPath}.${key}` : key;

        if (key === "estimatedDeliveryDate" && isNonEmpty(val)) {
          matches.push({ path: nextPath, value: val });
        }

        if (val && (typeof val === "object" || Array.isArray(val))) {
          walk(val, nextPath);
          continue;
        }

        if (typeof val === "string") {
          if (val.includes("estimatedDeliveryDate")) {
            const parsed = parseJsonSafe(val);
            if (parsed) {
              walk(parsed, `${nextPath}(parsed)`);
            }
          } else {
            if (
              key === "x_additionalShippingInfo" ||
              key === "x_additionalShippingGroupInfo" ||
              key === "x_logisticData"
            ) {
              const parsed = parseJsonSafe(val);
              if (parsed) {
                walk(parsed, `${nextPath}(parsed)`);
              }
            }
          }
        }
      }
      return;
    }
  }

  walk(obj, basePath);
  return matches;
}

async function readNdjsonStream(filePath, onOrder) {
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const order = parseJsonSafe(trimmed);
    if (order) await onOrder(order);
  }
}

async function readJsonArray(filePath, onOrder) {
  const raw = await fsp.readFile(filePath, "utf8");
  const data = parseJsonSafe(raw);
  const arr = Array.isArray(data) ? data : [];
  for (const order of arr) {
    await onOrder(order);
  }
}

/**
 * @param {{filePath: string, fields?: string[]}} params
 * @returns {Promise<{file: {relative:string, absolute:string}, totalInFile:number, matched:number, items:any[]}>}
 */
async function filterOrdersWithEDDFromFile({ filePath, fields }) {
  const absolute = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);

  if (!fs.existsSync(absolute)) {
    throw new Error(`Arquivo não encontrado: ${absolute}`);
  }

  const ext = path.extname(absolute).toLowerCase();
  let totalInFile = 0;
  const results = [];

  const handleOrder = async (order) => {
    totalInFile++;
    const eddMatches = findEstimatedDeliveryDateMatches(order);

    if (eddMatches.length > 0) {
      const payload = fields?.length ? project(order, fields) : order;
      results.push({
        ...(fields?.length ? payload : payload),
        _eddMatches: eddMatches,
      });
    }
  };

  if (ext === ".ndjson") {
    await readNdjsonStream(absolute, handleOrder);
  } else if (ext === ".json") {
    await readJsonArray(absolute, handleOrder);
  } else {
    await readNdjsonStream(absolute, handleOrder);
  }

  return {
    file: { relative: path.relative(process.cwd(), absolute), absolute },
    totalInFile,
    matched: results.length,
    items: results,
  };
}

module.exports = filterOrdersWithEDDFromFile;
