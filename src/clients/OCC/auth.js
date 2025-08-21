const axios = require("axios");
const qs = require("qs");
const Env_Variables = require("../../config/env_variables");

async function loginOCC() {
  const occEnv = Env_Variables.OCC_URL;
  const appKey = Env_Variables.OCC_TOKEN;

  const url = `${occEnv}ccadmin/v1/mfalogin/`;

  const headers = {
    "Content-Type": "application/x-www-form-urlencoded",
    Authorization: `Bearer ${appKey}`,
  };

  const data = qs.stringify({
    grant_type: "client_credentials",
  });

  try {
    const response = await axios.post(url, data, { headers });

    return response.data;
  } catch (err) {
    console.error("Erro no login OCC:", err.response?.data || err.message);
  }
}

module.exports = loginOCC;
