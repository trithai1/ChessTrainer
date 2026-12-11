import express from "express";
import cors from "cors";
import profileRouter from "./routes/profile.js";


const app = express();

app.use(express.json());
app.use(cors({
  origin: [process.env.CLIENT_URL, "https://chess-api.com/v1"],
}));

app.use((req, res, next) => {
  console.log("Request coming in!");
  next();
});

app.get("/", (req, res) => {
  res.status(200).send("Health Check, coming from server");
});

app.use("/api/profiles", profileRouter);

app.listen(process.env.PORT, () => console.log(`Server starting up on port ${process.env.PORT}`));
