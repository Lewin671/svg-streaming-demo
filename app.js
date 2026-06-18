const svg = document.querySelector("#streamSvg");
const codeOutput = document.querySelector("#codeOutput");
const cursor = document.querySelector("#cursor");
const timeline = document.querySelector("#timeline");
const playBtn = document.querySelector("#playBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const resetBtn = document.querySelector("#resetBtn");
const stepBtn = document.querySelector("#stepBtn");
const speedRange = document.querySelector("#speedRange");
const emptyState = document.querySelector("#emptyState");
const nodeMetric = document.querySelector("#nodeMetric");
const byteMetric = document.querySelector("#byteMetric");
const progressText = document.querySelector("#progressText");
const chunkText = document.querySelector("#chunkText");
const assistantText = document.querySelector("#assistantText");
const typingDots = document.querySelector("#typingDots");

const svgOpen =
  '<svg viewBox="0 0 960 640" xmlns="http://www.w3.org/2000/svg" role="img">\n';
const svgClose = "</svg>";

const chunks = [
  {
    label: "defs",
    note: "准备渐变、滤镜和背景纹理。",
    code: `  <defs>
    <linearGradient id="panelGradient" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#e8f6f8"/>
    </linearGradient>
    <linearGradient id="signalGradient" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ca5f2c"/>
      <stop offset="52%" stop-color="#0f8ea0"/>
      <stop offset="100%" stop-color="#6e62c7"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#172033" flood-opacity=".16"/>
    </filter>
  </defs>`,
  },
  {
    label: "stage",
    note: "画出可视化工作区底板。",
    code: `  <rect x="80" y="72" width="800" height="496" rx="28" fill="url(#panelGradient)" filter="url(#softShadow)"/>
  <rect x="112" y="108" width="736" height="428" rx="20" fill="#f8fbff" stroke="#ccd5e3"/>
  <path d="M112 164h736" stroke="#d9dee8" stroke-width="2"/>
  <circle cx="142" cy="136" r="8" fill="#be4b6d"/>
  <circle cx="168" cy="136" r="8" fill="#e7a742"/>
  <circle cx="194" cy="136" r="8" fill="#27845d"/>`,
  },
  {
    label: "prompt",
    note: "生成左侧提示词面板。",
    code: `  <g>
    <rect x="144" y="196" width="234" height="274" rx="18" fill="#ffffff" stroke="#d9dee8"/>
    <text x="170" y="234" fill="#172033" font-size="20" font-weight="700">Prompt</text>
    <rect x="170" y="258" width="158" height="12" rx="6" fill="#d9dee8"/>
    <rect x="170" y="284" width="184" height="12" rx="6" fill="#d9dee8"/>
    <rect x="170" y="310" width="132" height="12" rx="6" fill="#d9dee8"/>
    <rect x="170" y="356" width="156" height="40" rx="10" fill="#172033"/>
    <text x="194" y="382" fill="#ffffff" font-size="15" font-weight="700">stream SVG</text>
  </g>`,
  },
  {
    label: "viewport",
    note: "创建 SVG 预览窗口。",
    code: `  <g>
    <rect x="420" y="196" width="388" height="274" rx="18" fill="#ffffff" stroke="#d9dee8"/>
    <rect x="444" y="224" width="340" height="202" rx="16" fill="#121826"/>
    <path d="M468 390 C530 318, 580 352, 628 292 S714 218, 760 268" fill="none" stroke="url(#signalGradient)" stroke-width="8" stroke-linecap="round"/>
    <path class="dash-flow" d="M468 390 C530 318, 580 352, 628 292 S714 218, 760 268" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".72"/>
  </g>`,
  },
  {
    label: "nodes",
    note: "把图形节点插入到曲线路径上。",
    code: `  <g>
    <circle class="pulse-node" cx="468" cy="390" r="18" fill="#ca5f2c"/>
    <circle class="pulse-node" cx="628" cy="292" r="18" fill="#0f8ea0"/>
    <circle class="pulse-node" cx="760" cy="268" r="18" fill="#6e62c7"/>
    <circle cx="468" cy="390" r="7" fill="#ffffff"/>
    <circle cx="628" cy="292" r="7" fill="#ffffff"/>
    <circle cx="760" cy="268" r="7" fill="#ffffff"/>
  </g>`,
  },
  {
    label: "tokens",
    note: "补充流式 token 和完成状态。",
    code: `  <g>
    <rect x="452" y="446" width="68" height="10" rx="5" fill="#ca5f2c"/>
    <rect x="532" y="446" width="104" height="10" rx="5" fill="#0f8ea0"/>
    <rect x="648" y="446" width="82" height="10" rx="5" fill="#6e62c7"/>
    <rect x="742" y="446" width="34" height="10" rx="5" fill="#27845d"/>
    <text x="444" y="492" fill="#475467" font-size="17" font-weight="700">SVG DOM updates as chunks arrive</text>
  </g>`,
  },
  {
    label: "finish",
    note: "输出完成，保持可交互预览。",
    code: `  <g>
    <path d="M254 500h452" stroke="#d9dee8" stroke-width="2"/>
    <circle cx="254" cy="500" r="10" fill="#27845d"/>
    <circle cx="404" cy="500" r="10" fill="#0f8ea0"/>
    <circle cx="554" cy="500" r="10" fill="#ca5f2c"/>
    <circle cx="706" cy="500" r="10" fill="#6e62c7"/>
    <text x="226" y="532" fill="#667085" font-size="15">defs</text>
    <text x="376" y="532" fill="#667085" font-size="15">layout</text>
    <text x="526" y="532" fill="#667085" font-size="15">paths</text>
    <text x="670" y="532" fill="#667085" font-size="15">complete</text>
  </g>`,
  },
];

let currentChunk = 0;
let renderedCode = svgOpen;
let timer = null;
let isRunning = false;
let isPaused = false;
let assistantRunId = 0;

function parseSvgFragment(fragment) {
  const template = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  template.innerHTML = fragment;
  return Array.from(template.childNodes).filter((node) => node.nodeType === Node.ELEMENT_NODE);
}

function renderChunk() {
  if (currentChunk >= chunks.length) {
    finishStream();
    return;
  }

  const chunk = chunks[currentChunk];
  const nodes = parseSvgFragment(chunk.code);

  nodes.forEach((node, index) => {
    node.classList.add("streamed-node");
    node.style.animationDelay = `${index * 55}ms`;
    svg.appendChild(node);
  });

  renderedCode += `${chunk.code}\n`;
  codeOutput.textContent = renderedCode;
  emptyState.classList.add("hidden");
  appendTimeline(chunk);
  currentChunk += 1;
  updateStats();
  streamAssistantText(chunk.note);

  if (currentChunk >= chunks.length) {
    finishStream();
  }
}

function appendTimeline(chunk) {
  const item = document.createElement("div");
  item.className = "timeline-item";
  item.innerHTML = `<strong>${chunk.label}</strong><span>${chunk.note}</span><time>${String(
    currentChunk + 1,
  ).padStart(2, "0")}</time>`;
  timeline.prepend(item);
}

function updateStats() {
  const percent = Math.round((currentChunk / chunks.length) * 100);
  const bytes = new Blob([renderedCode + (currentChunk === chunks.length ? svgClose : "")]).size;
  const elements = svg.querySelectorAll("*").length - 2;
  progressText.textContent = `${percent}%`;
  chunkText.textContent = `${currentChunk}/${chunks.length}`;
  nodeMetric.textContent = `${Math.max(elements, 0)} nodes`;
  byteMetric.textContent = `${bytes} bytes`;
}

function streamAssistantText(text) {
  assistantRunId += 1;
  const runId = assistantRunId;
  assistantText.textContent = "";
  let i = 0;
  const write = () => {
    if (runId !== assistantRunId) {
      return;
    }
    assistantText.textContent += text[i] ?? "";
    i += 1;
    if (i < text.length) {
      window.setTimeout(write, 18);
    }
  };
  write();
}

function startStream() {
  if (currentChunk >= chunks.length) {
    resetStream();
  }
  isRunning = true;
  isPaused = false;
  playBtn.querySelector("span").textContent = "生成中";
  pauseBtn.disabled = false;
  stepBtn.disabled = true;
  scheduleNext();
}

function scheduleNext() {
  window.clearTimeout(timer);
  if (!isRunning || isPaused || currentChunk >= chunks.length) {
    return;
  }
  timer = window.setTimeout(() => {
    if (!isRunning || isPaused) {
      return;
    }
    renderChunk();
    scheduleNext();
  }, Number(speedRange.value));
}

function pauseStream() {
  if (!isRunning) {
    return;
  }
  isPaused = !isPaused;
  window.clearTimeout(timer);
  pauseBtn.querySelector("span").textContent = isPaused ? "继续" : "暂停";
  playBtn.querySelector("span").textContent = isPaused ? "继续生成" : "生成中";
  stepBtn.disabled = !isPaused;
  if (!isPaused) {
    scheduleNext();
  }
}

function finishStream() {
  window.clearTimeout(timer);
  isRunning = false;
  isPaused = false;
  pauseBtn.disabled = true;
  stepBtn.disabled = false;
  playBtn.querySelector("span").textContent = "重新生成";
  pauseBtn.querySelector("span").textContent = "暂停";
  codeOutput.textContent = `${renderedCode}${svgClose}`;
  cursor.style.display = "none";
  typingDots.style.display = "none";
  assistantRunId += 1;
  assistantText.textContent = "SVG 已按片段完成渲染。你可以重置、单步回放，或调整速度重新观察。";
  updateStats();
}

function resetStream() {
  window.clearTimeout(timer);
  Array.from(svg.children).forEach((child) => {
    if (!["title", "desc"].includes(child.tagName.toLowerCase())) {
      child.remove();
    }
  });
  currentChunk = 0;
  renderedCode = svgOpen;
  isRunning = false;
  isPaused = false;
  codeOutput.textContent = renderedCode;
  timeline.textContent = "";
  emptyState.classList.remove("hidden");
  cursor.style.display = "";
  typingDots.style.display = "";
  playBtn.querySelector("span").textContent = "开始生成";
  pauseBtn.querySelector("span").textContent = "暂停";
  pauseBtn.disabled = true;
  stepBtn.disabled = false;
  assistantRunId += 1;
  assistantText.textContent = "我会实时拼装 SVG，并在右侧显示每个片段到达后的 DOM 更新。";
  updateStats();
}

function stepStream() {
  if (currentChunk >= chunks.length) {
    resetStream();
  }
  renderChunk();
}

playBtn.addEventListener("click", startStream);
pauseBtn.addEventListener("click", pauseStream);
resetBtn.addEventListener("click", resetStream);
stepBtn.addEventListener("click", stepStream);
speedRange.addEventListener("input", () => {
  if (isRunning && !isPaused) {
    scheduleNext();
  }
});

resetStream();
