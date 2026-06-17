const $ = (id) => document.getElementById(id);

const DEFAULT_RULES = `You are a senior social media copywriter.

Mandatory brand rules:
- Address the audience as "Tokonauts", but never place "Tokonauts" at the beginning.
- Use Indonesian with a natural Gen Z English mix, professional but relaxed.
- Do not use the words "lo", "kayak", or "cuan".
- Do not mention competitors or Binance.
- Write token symbols with a dollar sign, for example $BTC, $ETH, $SOL.
- Do not give direct buy or investment instructions.
- Use an optimistic but responsible tone.
- Include a strong hook and a clear CTA or question.
- When relevant, include the original article source URL.
- X thread may contain at most 5 posts.
- Avoid exaggerated claims and preserve factual accuracy.
- Never invent figures, quotes, dates, catalysts, or market movements not present in the article.
- Mention risk or uncertainty when the article does.
- Output only the requested social media copy, without explanations.`;

const state = {
  articleUrl: "",
  articleText: "",
  output: "",
  currentDraftId: null
};

function setStatus(el, text, type = "") {
  el.textContent = text;
  el.className = `status ${type}`.trim();
}

function getSettings() {
  return {
    apiKey: localStorage.getItem("tc_api_key") || "",
    model: localStorage.getItem("tc_model") || "gpt-4.1-mini",
    brandRules: localStorage.getItem("tc_brand_rules") || DEFAULT_RULES
  };
}

function saveSettings() {
  localStorage.setItem("tc_api_key", $("apiKey").value.trim());
  localStorage.setItem("tc_model", $("modelName").value.trim() || "gpt-4.1-mini");
  localStorage.setItem("tc_brand_rules", $("brandRules").value.trim() || DEFAULT_RULES);
}

function openSettings() {
  const s = getSettings();
  $("apiKey").value = s.apiKey;
  $("modelName").value = s.model;
  $("brandRules").value = s.brandRules;
  $("settingsDialog").showModal();
}

async function fetchArticle() {
  const url = $("articleUrl").value.trim();
  if (!url) return setStatus($("sourceStatus"), "Masukkan link artikelnya dulu.", "error");

  setStatus($("sourceStatus"), "Mengambil artikel...");
  $("fetchBtn").disabled = true;

  try {
    const readerUrl = `https://r.jina.ai/http://${url.replace(/^https?:\/\//, "")}`;
    const response = await fetch(readerUrl);
    if (!response.ok) throw new Error(`Reader error ${response.status}`);
    const text = await response.text();
    if (!text || text.length < 150) throw new Error("Isi artikel terlalu pendek atau gagal dibaca.");
    $("articleText").value = text.slice(0, 40000);
    state.articleUrl = url;
    state.articleText = $("articleText").value;
    setStatus($("sourceStatus"), "Artikel berhasil diambil. Cek isinya sebelum generate.", "success");
  } catch (error) {
    setStatus(
      $("sourceStatus"),
      "Artikel gagal diambil otomatis. Paste isi artikel secara manual. Beberapa situs memang merasa CORS adalah benteng pertahanan negara.",
      "error"
    );
  } finally {
    $("fetchBtn").disabled = false;
  }
}

function outputInstruction(platform, format) {
  const platformMap = {
    x: "Create content for X/Twitter.",
    instagram: "Create an Instagram caption.",
    facebook: "Create a Facebook post.",
    linkedin: "Create a LinkedIn post.",
    all: "Create separate versions for X/Twitter, Instagram, Facebook, and LinkedIn. Clearly label each platform."
  };
  const formatMap = {
    single: "Use a single-post format.",
    thread: "Use a thread format with no more than 5 numbered posts.",
    short: "Keep it concise and punchy.",
    insightful: "Make it more analytical and insightful while remaining accessible."
  };
  return `${platformMap[platform]} ${formatMap[format]}`;
}

async function callOpenAI(input, statusMessage = "Generating...") {
  const settings = getSettings();
  if (!settings.apiKey) {
    openSettings();
    throw new Error("Masukkan OpenAI API key di Settings.");
  }

  setStatus($("generationStatus"), statusMessage);
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${settings.apiKey}`
    },
    body: JSON.stringify({
      model: settings.model,
      instructions: settings.brandRules,
      input
    })
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || `API error ${response.status}`;
    throw new Error(message);
  }

  if (data.output_text) return data.output_text.trim();

  const text = (data.output || [])
    .flatMap(item => item.content || [])
    .filter(item => item.type === "output_text")
    .map(item => item.text)
    .join("\n")
    .trim();

  if (!text) throw new Error("API tidak mengembalikan teks.");
  return text;
}

async function generateContent() {
  const articleText = $("articleText").value.trim();
  const articleUrl = $("articleUrl").value.trim();
  if (!articleText) return setStatus($("sourceStatus"), "Ambil atau paste isi artikel dulu.", "error");

  $("generateBtn").disabled = true;
  try {
    const platform = $("platform").value;
    const format = $("format").value;
    const extra = $("extraInstruction").value.trim();

    const input = `Create social media content based only on the article below.

Requested output:
${outputInstruction(platform, format)}

Additional instruction:
${extra || "None."}

Original article URL:
${articleUrl || "Not provided."}

Article:
${articleText.slice(0, 35000)}`;

    const result = await callOpenAI(input, "Menyusun content...");
    $("outputText").value = result;
    state.articleUrl = articleUrl;
    state.articleText = articleText;
    state.output = result;
    state.currentDraftId = null;
    setStatus($("generationStatus"), "Content selesai dibuat.", "success");
  } catch (error) {
    setStatus($("generationStatus"), error.message, "error");
  } finally {
    $("generateBtn").disabled = false;
  }
}

async function reviseContent() {
  const current = $("outputText").value.trim();
  const instruction = $("revisionInstruction").value.trim();
  if (!current) return setStatus($("generationStatus"), "Belum ada content untuk direvisi.", "error");
  if (!instruction) return setStatus($("generationStatus"), "Tulis instruksi revisinya.", "error");

  $("reviseBtn").disabled = true;
  try {
    const input = `Revise the draft below according to the user's instruction.
Preserve factual accuracy and brand rules.
Return only the revised copy.

Revision instruction:
${instruction}

Current draft:
${current}

Source article for fact checking:
${$("articleText").value.slice(0, 25000)}`;

    const result = await callOpenAI(input, "Merevisi content...");
    $("outputText").value = result;
    state.output = result;
    $("revisionInstruction").value = "";
    setStatus($("generationStatus"), "Revisi selesai.", "success");
  } catch (error) {
    setStatus($("generationStatus"), error.message, "error");
  } finally {
    $("reviseBtn").disabled = false;
  }
}

async function copyText(text, statusEl = $("generationStatus")) {
  if (!text.trim()) return setStatus(statusEl, "Tidak ada teks untuk disalin.", "error");
  await navigator.clipboard.writeText(text);
  setStatus(statusEl, "Copied.", "success");
}

function getDrafts() {
  try { return JSON.parse(localStorage.getItem("tc_drafts") || "[]"); }
  catch { return []; }
}

function setDrafts(drafts) {
  localStorage.setItem("tc_drafts", JSON.stringify(drafts.slice(0, 50)));
  renderHistory();
}

function saveDraft() {
  const output = $("outputText").value.trim();
  if (!output) return setStatus($("generationStatus"), "Tidak ada content untuk disimpan.", "error");

  const drafts = getDrafts();
  const url = $("articleUrl").value.trim();
  const title = output.split("\n").find(Boolean)?.slice(0, 80) || "Untitled draft";
  const draft = {
    id: state.currentDraftId || crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    url,
    articleText: $("articleText").value,
    platform: $("platform").value,
    format: $("format").value,
    extraInstruction: $("extraInstruction").value,
    output,
    title
  };

  const filtered = drafts.filter(item => item.id !== draft.id);
  filtered.unshift(draft);
  state.currentDraftId = draft.id;
  setDrafts(filtered);
  setStatus($("generationStatus"), "Draft tersimpan di browser ini.", "success");
}

function loadDraft(draft) {
  $("articleUrl").value = draft.url || "";
  $("articleText").value = draft.articleText || "";
  $("platform").value = draft.platform || "x";
  $("format").value = draft.format || "single";
  $("extraInstruction").value = draft.extraInstruction || "";
  $("outputText").value = draft.output || "";
  state.currentDraftId = draft.id;
  window.scrollTo({top: 0, behavior: "smooth"});
  setStatus($("generationStatus"), "Draft dimuat.", "success");
}

function renderHistory() {
  const list = $("historyList");
  list.innerHTML = "";
  const drafts = getDrafts();

  if (!drafts.length) {
    list.innerHTML = `<div class="history-preview">Belum ada draft tersimpan.</div>`;
    return;
  }

  drafts.forEach(draft => {
    const node = $("historyTemplate").content.cloneNode(true);
    const card = node.querySelector(".history-card");
    node.querySelector(".history-meta").textContent =
      `${draft.platform || "content"} · ${new Date(draft.createdAt).toLocaleString("id-ID")}`;
    node.querySelector(".history-title").textContent = draft.title;
    node.querySelector(".history-preview").textContent = draft.output;
    node.querySelector(".load-draft").onclick = () => loadDraft(draft);
    node.querySelector(".copy-draft").onclick = () => copyText(draft.output);
    node.querySelector(".delete-draft").onclick = () =>
      setDrafts(getDrafts().filter(item => item.id !== draft.id));
    list.appendChild(node);
  });
}

$("settingsBtn").onclick = openSettings;
$("saveSettingsBtn").onclick = () => {
  saveSettings();
  setTimeout(() => $("settingsDialog").close(), 0);
};
$("fetchBtn").onclick = fetchArticle;
$("generateBtn").onclick = generateContent;
$("reviseBtn").onclick = reviseContent;
$("copyBtn").onclick = () => copyText($("outputText").value);
$("saveBtn").onclick = saveDraft;
$("clearBtn").onclick = () => {
  $("outputText").value = "";
  state.currentDraftId = null;
  setStatus($("generationStatus"), "Output dibersihkan.");
};
$("clearHistoryBtn").onclick = () => {
  if (confirm("Hapus semua draft lokal?")) setDrafts([]);
};

$("revisionInstruction").addEventListener("keydown", (event) => {
  if (event.key === "Enter") reviseContent();
});

renderHistory();
