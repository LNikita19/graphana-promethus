const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const client = require("prom-client");  // this is for metrix collection
// const responseTime = require("response-time");
const doSomeHeavyTask = require("../util");

const app = express();

const collctDefaultMetrics = client.collectDefaultMetrics;  // collectdefault it collect ram memory utilization ,so it start collect metrics
collctDefaultMetrics({ register: client.register });


// const responseTime = new client.Histogram({
//   name: "response_time_histogram",
//   help: "Response time in ms",
//   labelNames: ["method","route","status_code"],
//   buckets: [1,50, 100, 200, 300, 400, 500, 750, 1000, 2000, 5000],
// });

// app.use(responseTime((req, res, time) => {
//   responseTime.labels(req.method, req.route ? req.route.path : req.path, res.statusCode).observe(time);
// })   
// );
app.use(cors());

app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));



app.get("/", (req, res) => {
  res.send("API is running");
});

app.get("/slow", async (req, res) => {
  try {
    const timeTaken = await doSomeHeavyTask();
    return res.json({ messsage: `This was a slow request taking ${timeTaken} ms` });

  } catch (err) {
    console.error("Error in /slow route:", err);
    res.status(500).send("Internal Server Error");
  }
});


app.get("/metrics", async (req, res) => {
  res.setHeader("Content-Type", client.register.contentType);
  const metrics = await client.register.metrics();
  res.send(metrics);
});

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
