const chatEl = document.getElementById("chat");
const composerEl = document.getElementById("composer");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("send-btn");
const resetBtn = document.getElementById("reset-btn");

function appendMessage(role, text) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${role}`;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  wrapper.appendChild(bubble);
  chatEl.appendChild(wrapper);
  chatEl.scrollTop = chatEl.scrollHeight;
  return bubble;
}

function setBusy(busy) {
  inputEl.disabled = busy;
  sendBtn.disabled = busy;
  sendBtn.textContent = busy ? "..." : "Send";
}

async function handleSend(text) {
  appendMessage("user", text);
  const assistantBubble = appendMessage("assistant", "");
  setBusy(true);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });

    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => `HTTP ${res.status}`);
      assistantBubble.textContent = `[Error] ${errText}`;
      assistantBubble.parentElement.classList.add("error");
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      full += decoder.decode(value, { stream: true });
      assistantBubble.textContent = full;
      chatEl.scrollTop = chatEl.scrollHeight;
    }
    if (!full.trim()) {
      assistantBubble.textContent = "[No response text received]";
    }
  } catch (err) {
    assistantBubble.textContent = `[Error] ${err instanceof Error ? err.message : String(err)}`;
    assistantBubble.parentElement.classList.add("error");
  } finally {
    setBusy(false);
    inputEl.focus();
  }
}

composerEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;
  inputEl.value = "";
  inputEl.style.height = "auto";
  handleSend(text);
});

inputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    composerEl.requestSubmit();
  }
});

inputEl.addEventListener("input", () => {
  inputEl.style.height = "auto";
  inputEl.style.height = `${Math.min(inputEl.scrollHeight, 160)}px`;
});

resetBtn.addEventListener("click", async () => {
  await fetch("/api/reset", { method: "POST" }).catch(() => {});
  chatEl.innerHTML = "";
  appendMessage(
    "assistant",
    "New conversation started. Describe a residential or commercial deal to get started.",
  );
  inputEl.focus();
});
