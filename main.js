const express = require("express");
const cors = require("cors");
const Env_Variables = require("./src/config/env_variables");

const app = express();

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const allowedOrigins = ["http://localhost:3001", Env_Variables.FRONTEND_URL];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(require("./src/routes/routes"));

const port = Env_Variables.PORT || 3000;

app.listen(port, () => {
  console.log("info", `Listening on port ${port}`);
});
