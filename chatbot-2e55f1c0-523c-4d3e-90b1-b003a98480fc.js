(function () {
  if (window.__chatbot_loaded__) return;
  window.__chatbot_loaded__ = true;

  /* =========================
     CONFIG
  ========================= */
  const CHATBOT_UUID = "2e55f1c0-523c-4d3e-90b1-b003a98480fc";
  const CHAT_ENDPOINT = "https://chatbot-worker.couch-oval-attain.workers.dev";
  const CHAT_URL = "http://10.84.193.119:8080/chatbot.html?uuid=" + encodeURIComponent(CHATBOT_UUID);

  sessionStorage.setItem("chat_uuid", CHATBOT_UUID);

  /* =========================
     Load isMobile.js
  ========================= */
  if (!window.isMobile) {
    const m = document.createElement("script");
    m.src = "https://cdn.jsdelivr.net/npm/ismobilejs@1.1.1/dist/isMobile.min.js";
    document.head.appendChild(m);
  }

  /* =========================
     Load Tailwind
  ========================= */
  if (!document.getElementById("tailwind-chatbot")) {
    const s = document.createElement("script");
    s.id = "tailwind-chatbot";
    s.src = "https://cdn.tailwindcss.com";
    document.head.appendChild(s);
  }

  /* =========================
     Load marked.js
  ========================= */
  if (!window.marked) {
    const mk = document.createElement("script");
    mk.src = "https://cdn.jsdelivr.net/npm/marked/marked.min.js";
    document.head.appendChild(mk);
  }

  /* =========================
     Wait for libs
  ========================= */
  const wait = setInterval(() => {
    if (window.tailwind && window.marked && window.isMobile) {
      clearInterval(wait);
      initChatbot();
    }
  }, 50);

  function initChatbot() {
    const root = document.createElement("div");
    root.id = "chatbot-root";

    root.innerHTML = `
<button id="chatbot-toggle"
  class="fixed bottom-4 right-4 w-14 h-14 rounded-full bg-black
         hover:bg-gray-700 flex items-center justify-center z-50 shadow-lg">
  <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"
    fill="none" stroke="white" stroke-width="2" viewBox="0 0 24 24">
    <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"></path>
  </svg>
</button>

<div id="chatbot-panel"
  class="hidden fixed bottom-[calc(4rem+1.5rem)] right-4 bg-white
         w-[440px] h-[580px] rounded-lg border shadow-lg z-50 flex flex-col">

  <div class="p-4 border-b">
    <h2 class="font-semibold text-lg">Chatbot</h2>
    <p class="text-sm text-gray-500">Your AI Assistant</p>
  </div>

  <div id="chatbot-messages"
    class="flex-1 overflow-y-auto px-4 py-2 text-sm"></div>

  <form id="chatbot-form"
    class="flex gap-2 p-4 border-t">
    <input id="chatbot-input"
      class="flex-1 border rounded-md px-4 py-2 text-sm focus:outline-none"
      placeholder="Type your message" />
    <button class="bg-black text-white px-4 text-sm rounded-md">Send</button>
  </form>
</div>
    `;

    document.body.appendChild(root);

    const toggle = document.getElementById("chatbot-toggle");
    const panel = document.getElementById("chatbot-panel");
    const form = document.getElementById("chatbot-form");
    const input = document.getElementById("chatbot-input");
    const messages = document.getElementById("chatbot-messages");

    /* =========================
       Toggle Logic
    ========================= */
    toggle.onclick = () => {
      if (window.isMobile.any) {
        window.location.href = CHAT_URL;
      } else {
        panel.classList.toggle("hidden");
      }
    };

    /* =========================
       Message Renderer
    ========================= */
    function addMessage(role, text, id = null) {
      const row = document.createElement("div");
      row.className = `flex my-3 ${role === "User" ? "justify-end" : ""}`;
      if (id) row.id = id;

      const bubble = document.createElement("div");
      bubble.className =
        role === "User"
          ? "px-4 py-2 rounded-xl bg-black text-white max-w-[75%]"
          : "px-4 py-2 rounded-xl bg-gray-100 text-gray-500 max-w-[75%]";

      bubble.innerHTML = role === "AI" ? marked.parse(text) : text;
      row.appendChild(bubble);

      messages.appendChild(row);
      messages.scrollTop = messages.scrollHeight;
    }

    function showTyping() {
      if (document.getElementById("typing-indicator")) return;
      addMessage("AI", "typing...", "typing-indicator");
    }

    function removeTyping() {
      const el = document.getElementById("typing-indicator");
      if (el) el.remove();
    }

    addMessage("AI", "Hi! How can I help you today?");

    /* =========================
       Submit Handler
    ========================= */
    form.onsubmit = async (e) => {
      e.preventDefault();

      const msg = input.value.trim();
      if (!msg) return;

      input.value = "";
      addMessage("User", msg);
      showTyping();

      try {
        const res = await fetch(CHAT_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uuid: CHATBOT_UUID, message: msg })
        });

        const raw = await res.text();
        let reply;

        try {
          reply = JSON.parse(raw).reply ?? raw;
        } catch {
          reply = raw;
        }

        removeTyping();
        addMessage("AI", reply || "No response");
      } catch {
        removeTyping();
        addMessage("AI", "Backend not reachable");
      }
    };
  }
})();