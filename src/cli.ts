import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createConversation, sendMessage } from "./agent/converse.js";

async function main(): Promise<void> {
  console.log("AI Broker Underwriting Assistant (GTA/Ontario)");
  console.log("Describe a residential or commercial deal to get started. Type 'exit' to quit.\n");

  const conversation = createConversation();
  const rl = readline.createInterface({ input, output });

  for (;;) {
    const userInput = await rl.question("You: ");
    const trimmed = userInput.trim();
    if (trimmed.toLowerCase() === "exit" || trimmed.toLowerCase() === "quit") {
      break;
    }
    if (trimmed.length === 0) continue;

    output.write("\nAssistant: ");
    try {
      await sendMessage(conversation, trimmed, (chunk) => output.write(chunk));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`\n[Error] ${message}\n`);
    }
    output.write("\n\n");
  }

  rl.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
