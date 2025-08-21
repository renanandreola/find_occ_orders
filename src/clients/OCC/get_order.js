const axios = require("axios");
const Env_Variables = require("../../config/env_variables");

function project(obj, fields) {
  if (!fields?.length) return obj;
  const out = {};
  for (const f of fields) {
    if (Object.prototype.hasOwnProperty.call(obj, f)) {
      out[f] = obj[f];
    }
  }
  return out;
}

/**
 * @param {{start:string, end:string, access_token:string, limit?:number, fields?:string[]}} params
 */
async function getOrdersByDateRange({
  start,
  end,
  access_token,
  limit = 250,
  fields,
}) {
  const baseUrl = `${Env_Variables.OCC_URL}ccadmin/v1/orders`;
  const headers = { Authorization: `Bearer ${access_token}` };
  const q = `submittedDate gt "${start}" and submittedDate lt "${end}"`;

  let offset = 0;
  let total = 0;
  const allItems = [];

  while (true) {
    const params = { offset, limit, queryFormat: "SCIM", q };
    const { data } = await axios.get(baseUrl, { headers, params });

    total = data.totalResults ?? data.total ?? total;
    const items = Array.isArray(data.items) ? data.items : [];
    allItems.push(...items);

    if (items.length < limit || allItems.length >= total) break;
    offset += limit;
  }

  const projected = fields?.length
    ? allItems.map((o) => project(o, fields))
    : allItems;

  return { total, items: projected };
}

module.exports = getOrdersByDateRange;
