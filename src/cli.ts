import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import Anthropic from "@anthropic-ai/sdk";
import { TOOL_DEFINITIONS, executeTool } from "./agent/tools.js";
import { SYSTEM_PROMPT } from "./agent/systemPrompt.js";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-4-8";

const client = new Anthropic();

const messages: Anthropic.MessageParam[] = [];

async function runTurn(): Promise<void> {
  // Loop until Claude produces a final (non-tool-use) response for this turn.
  for (;;) {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      thinking: { type: "adaptive" },
      output_config: { effort: "high" },
      tools: TOOL_DEFINITIONS,
      messages,
    });

    stream.on("text", (delta) => {
      output.write(delta);
    });

    const finalMessage = await stream.finalMessage();
    messages.push({ role: "assistant", content: finalMessage.content });
    output.write("\n");

    if (finalMessage.stop_reason !== "tool_use") {
      return;
    }

    const toolUseBlocks = finalMessage.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
    );

    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const toolUse of toolUseBlocks) {
      try {
        const result = executeTool(toolUse.name, toolUse.input as Record<string, unknown>);
        toolResults.push({ type: "tool_result", tool_use_id: toolUse.id, content: result });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: `Error: ${message}`,
          is_error: true,
        });
      }
    }

    messages.push({ role: "user", content: toolResults });
    // Loop again so Claude can read the tool results and respond.
  }
}

async function main(): Promise<void> {
  console.log("AI Broker Underwriting Assistant (GTA/Ontario)");
  console.log("Describe a residential or commercial deal to get started. Type 'exit' to quit.\n");

  const rl = readline.createInterface({ input, output });

  for (;;) {
    const userInput = await rl.question("You: ");
    const trimmed = userInput.trim();
    if (trimmed.toLowerCase() === "exit" || trimmed.toLowerCase() === "quit") {
      break;
    }
    if (trimmed.length === 0) continue;

    messages.push({ role: "user", content: trimmed });
    output.write("\nAssistant: ");
    try {
      await runTurn();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`\n[Error] ${message}\n`);
    }
    output.write("\n");
  }

  rl.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
