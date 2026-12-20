import { ChessBoard } from "../components/ChessBoard";
import { SideBar } from "../components/SideBar";
import { initializeChallenge } from "../chess/manager.js";
import { useEffect } from "react";


export function Challenge() {
  useEffect(() => {
    initializeChallenge().catch((error: unknown) => {
      console.error(`Challenge initialization failed: `, error);
    });
  }, []);

  return (
    <div className="game h-screen">
      <ChessBoard />
      <SideBar />
    </div>
  );
}