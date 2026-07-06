import Anthropic from "@anthropic-ai/sdk";
import { TOOL_DEFINITIONS, executeTool } from "./tools.js";
import { SYSTEM_PROMPT } from "./systemPrompt.js";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-4-8";

const client = new Anthropic();

export interface ConversationState {
  messages: Anthropic.MessageParam[];
}

export function createConversation(): ConversationState {
  return { messages: [] };
}

/**
 * Sends a user message, runs the tool-use loop to completion, and returns the
 * full assistant text for the turn. If onTextChunk is provided, it's called with
 * each text delta as it streams in (across every iteration of the tool loop).
 */
export async function sendMessage(
  state: ConversationState,
  userText: string,
  onTextChunk?: (chunk: string) => void,
): Promise<string> {
  state.messages.push({ role: "user", content: userText });
  let fullText = "";

  for (;;) {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      thinking: { type: "adaptive" },
      output_config: { effort: "high" },
      tools: TOOL_DEFINITIONS,
      messages: state.messages,
    });

    stream.on("text", (delta) => {
      fullText += delta;
      onTextChunk?.(delta);
    });

    const finalMessage = await stream.finalMessage();
    state.messages.push({ role: "assistant", content: finalMessage.content });

    if (finalMessage.stop_reason !== "tool_use") {
      return fullText;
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

    state.messages.push({ role: "user", content: toolResults });
    // Loop again so Claude can read the tool results and respond.
  }
}
