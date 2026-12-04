import express from "express";


const app = express();

app.use(express.json());

app.use((req, res, next) => {
  console.log("Request coming in!");
  next();
});

app.get("/", (req, res) => {
  res.status(200).send("Health Check, coming from server");
});

app.listen(process.env.PORT, () => console.log(`Server starting up on port ${process.env.PORT}`));
