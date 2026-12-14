/**
 * IMPORTANT:
 * ---------
 * Do not manually edit this file if you'd like to host your server on Colyseus Cloud
 *
 * If you're self-hosting, you can see "Raw usage" from the documentation.
 *
 * See: https://docs.colyseus.io/server
 */
import { matchMaker } from "colyseus";
import { saves } from "./saves.js";
import { listen } from "@colyseus/tools";

// Import Colyseus config
import app from "./app.config.js";

// Create and listen on 2567 (or PORT environment variable.)
await listen(app);
await saves?.restore((restoreKey) => matchMaker.createRoom("game", { restoreKey }));
