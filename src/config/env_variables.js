const dotenv = require("dotenv");
dotenv.config();

const Env_Variables = {
  OCC_TOKEN: process.env.OCC_TOKEN,
  OCC_URL: process.env.OCC_URL,
  FRONTEND_URL: process.env.FRONTEND_URL,
  PORT: process.env.PORT,
};

module.exports = Env_Variables;
