import type { GameRoom } from "../game/GameRoom.js";
import { log } from "../utils/logger.js";

const ADDR = process.env.CYNIC_REST_ADDR || "127.0.0.1:3030";
const API_KEY = process.env.CYNIC_API_KEY;

/**
 * Sends a game completion observation to the CYNIC kernel.
 * This anchors B&C games as Proof-of-Intelligence (PoIH) evidence.
 */
export async function observeGameEnd(room: GameRoom): Promise<void> {
  if (!API_KEY) {
    log.debug("cynic", "CYNIC_API_KEY not set, skipping observation");
    return;
  }

  const state = room.getState();
  
  // We only track authenticated games for PoIH
  const whiteWallet = state.white?.isAuthenticated ? state.white.id : null;
  const blackWallet = state.black?.isAuthenticated ? state.black.id : null;

  if (!whiteWallet && !blackWallet) {
    log.debug("cynic", "No authenticated players, skipping CYNIC observation");
    return;
  }

  const body = {
    tool: "game_completion",
    target: "chess",
    domain: "chess",
    status: "completed",
    project: "blitz-and-chill",
    agent_id: "ragnar-socket-server",
    value: {
      game_id: room.id,
      white_wallet: whiteWallet,
      black_wallet: blackWallet,
      result: state.result,
      reason: state.endReason,
      move_count: state.moves.length,
      duration_ms: Date.now() - room.createdAt,
      history: state.moves.map(m => m.san).join(" "),
      fen: state.fen
    },
    tags: ["poh", "chess-evidence"]
  };

  try {
    const resp = await fetch(`http://${ADDR}/observe`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify(body)
    });
    
    if (resp.ok) {
      log.info("cynic", `PoIH observation sent for game ${room.id}`);
    } else {
      const errorData = await resp.json().catch(() => ({}));
      log.warn("cynic", `Failed to send observation to kernel: ${resp.status} ${resp.statusText}`, errorData);
    }
  } catch (err) {
    log.error("cynic", "Connection error to CYNIC kernel", err);
  }
}
