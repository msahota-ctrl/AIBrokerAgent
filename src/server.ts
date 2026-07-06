import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { createConversation, sendMessage } from "./agent/converse.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// Single-user local app: one shared conversation for the life of the process.
let conversation = createConversation();

app.post("/api/chat", async (req, res) => {
  const userText = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!userText) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  res.setHeader("Content-Type", "text/plain; charset=utf-8");

  try {
    await sendMessage(conversation, userText, (chunk) => {
      res.write(chunk);
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.write(`\n\n[Error: ${message}]`);
  } finally {
    res.end();
  }
});

app.post("/api/reset", (_req, res) => {
  conversation = createConversation();
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`AI Broker Underwriting Assistant running at http://localhost:${PORT}`);
});
