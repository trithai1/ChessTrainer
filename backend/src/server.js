import express from "express";
import cors from "cors";
import profileRouter from "./routes/profile.js";
import analysisRouter from "./routes/analysis.js";
import challengeRouter from "./routes/challenge.js";
import { errorHandler } from "./middleware/errorHandler.js";


const app = express();

app.use(express.json());
app.use(cors({
  origin: [process.env.CLIENT_URL, "https://chess-api.com/v1"],
}));

app.use((req, res, next) => {
  res.on("finish", () => {
    console.log(`Request from ${req.user?.id}`);
  });
  
  next();
});

app.get("/", (req, res) => {
  res.status(200).send("Health Check, coming from server");
});

app.use("/api/profiles", profileRouter);

app.use("/api/analysis", analysisRouter);

app.use("/api/challenge", challengeRouter);

app.use(errorHandler);

app.listen(process.env.PORT, () => console.log(`Server starting up on port ${process.env.PORT}`));
