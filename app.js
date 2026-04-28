const SVG_NS = "http://www.w3.org/2000/svg";

const appState = {
  uiState: "idle",
  image: {
    url: "",
    naturalWidth: 0,
    naturalHeight: 0,
    loaded: false,
  },
  regions: [],
  activeRegionId: null,
  drag: {
    active: false,
    startX: 0,
    startY: 0,
  },
};

const refs = {
  imageUrl: document.getElementById("imageUrl"),
  loadBtn: document.getElementById("loadBtn"),
  statusText: document.getElementById("statusText"),
  workspaceSection: document.getElementById("workspaceSection"),
  previewImage: document.getElementById("previewImage"),
  overlaySvg: document.getElementById("overlaySvg"),
  regionsTbody: document.getElementById("regionsTbody"),
  addRegionBtn: document.getElementById("addRegionBtn"),
  generateBtn: document.getElementById("generateBtn"),
  codeModal: document.getElementById("codeModal"),
  codeOutput: document.getElementById("codeOutput"),
  copyBtn: document.getElementById("copyBtn"),
  copyStatus: document.getElementById("copyStatus"),
  closeModalBtn: document.getElementById("closeModalBtn"),
};

function setStatus(message, isError = false) {
  refs.statusText.textContent = message;
  refs.statusText.style.color = isError ? "#ff8a3d" : "#edf2ef";
}

function setCopyStatus(message, isError = false) {
  refs.copyStatus.textContent = message;
  refs.copyStatus.style.color = isError ? "#ff8a3d" : "#edf2ef";
}

function setUiState(nextState) {
  appState.uiState = nextState;
}

function isValidImageUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function createRegion() {
  return {
    id: crypto.randomUUID(),
    shape: "rect",
    x: 40,
    y: 40,
    width: 180,
    height: 120,
    strokeColor: "#ffffff",
    strokeWidth: 3,
    fillColor: "#ffffff",
    fillOpacity: 0,
    href: "",
    target: "_blank",
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function findRegionById(id) {
  return appState.regions.find((region) => region.id === id) || null;
}

function setActiveRegion(id) {
  appState.activeRegionId = id;
  renderRegionsTable();
  renderOverlay();
}

function ensureRegionBounds(region) {
  const maxWidth = Math.max(1, appState.image.naturalWidth);
  const maxHeight = Math.max(1, appState.image.naturalHeight);

  region.width = clamp(Number(region.width) || 1, 1, maxWidth);
  region.height = clamp(Number(region.height) || 1, 1, maxHeight);
  region.x = clamp(Number(region.x) || 0, 0, maxWidth - region.width);
  region.y = clamp(Number(region.y) || 0, 0, maxHeight - region.height);
  region.strokeWidth = clamp(Number(region.strokeWidth) || 1, 1, 30);
  region.fillOpacity = clamp(Number(region.fillOpacity) || 0, 0, 1);
}

function updateOverlayViewBox() {
  const { naturalWidth, naturalHeight } = appState.image;
  refs.overlaySvg.setAttribute("viewBox", `0 0 ${naturalWidth} ${naturalHeight}`);
  refs.overlaySvg.setAttribute("preserveAspectRatio", "none");
}

function renderOverlay() {
  refs.overlaySvg.innerHTML = "";

  appState.regions.forEach((region) => {
    ensureRegionBounds(region);

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", String(region.x));
    rect.setAttribute("y", String(region.y));
    rect.setAttribute("width", String(region.width));
    rect.setAttribute("height", String(region.height));
    rect.setAttribute("stroke", region.strokeColor);
    rect.setAttribute("stroke-width", String(region.strokeWidth));
    rect.setAttribute("fill", region.fillColor);
    rect.setAttribute("fill-opacity", String(region.fillOpacity));

    if (region.id === appState.activeRegionId) {
      rect.classList.add("active-shape");
      rect.setAttribute("vector-effect", "non-scaling-stroke");
      rect.style.filter = "drop-shadow(0 0 5px rgba(25,168,131,0.9))";
    }

    refs.overlaySvg.appendChild(rect);
  });
}

function buildRowInput(region, field, type = "text", extra = "") {
  const value = region[field];
  return `<input data-id="${region.id}" data-field="${field}" type="${type}" value="${value}" ${extra} />`;
}

function getTrashIconSvg() {
  return `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M9 3.75A1.75 1.75 0 0 1 10.75 2h2.5A1.75 1.75 0 0 1 15 3.75V4h4.25a.75.75 0 0 1 0 1.5h-.97l-.81 12.14A2.75 2.75 0 0 1 14.72 20H9.28a2.75 2.75 0 0 1-2.75-2.36L5.72 5.5h-.97a.75.75 0 0 1 0-1.5H9v-.25ZM10.75 3.5a.25.25 0 0 0-.25.25V4h3v-.25a.25.25 0 0 0-.25-.25h-2.5Zm-3.52 2L8.03 17.52c.05.57.53 1.01 1.1 1.01h5.74c.57 0 1.05-.44 1.1-1.01L16.77 5.5H7.23ZM10 8.25c.41 0 .75.34.75.75v5.5a.75.75 0 0 1-1.5 0V9c0-.41.34-.75.75-.75Zm4 0c.41 0 .75.34.75.75v5.5a.75.75 0 0 1-1.5 0V9c0-.41.34-.75.75-.75Z"/>
    </svg>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderRegionsTable() {
  if (appState.regions.length === 0) {
    refs.regionsTbody.innerHTML =
      '<tr><td colspan="5">尚未新增區域，請先點「新增區域」。</td></tr>';
    return;
  }

  refs.regionsTbody.innerHTML = appState.regions
    .map((region) => {
      const rowClass = region.id === appState.activeRegionId ? "active-row" : "";
      const activeClass = region.id === appState.activeRegionId ? "active" : "";

      return `
        <tr class="${rowClass}">
          <td class="active-col">
            <input
              class="active-radio"
              type="radio"
              name="activeRegion"
              data-action="active"
              data-id="${region.id}"
              ${activeClass ? 'checked="checked"' : ""}
              aria-label="Set active region"
            />
          </td>
          <td class="shape-col">
            <select data-id="${region.id}" data-field="shape">
              <option value="rect" selected>rect</option>
            </select>
            <div class="coord-row">
              ${buildRowInput(region, "x", "text")}
              ${buildRowInput(region, "y", "text")}
              ${buildRowInput(region, "width", "text")}
              ${buildRowInput(region, "height", "text")}
            </div>
          </td>
          <td class="border-width-fill-col">
            <div class="border-width-row">
              <div class="border-item">
                ${buildRowInput(region, "strokeColor", "color")}
              </div>
              <div class="width-item">
                ${buildRowInput(region, "strokeWidth", "number", 'step="1" min="1" max="30"')}
              </div>
            </div>
            <div class="fill-sub-row">
              <div class="color-picker">${buildRowInput(region, "fillColor", "color")}</div>
              <div class="opacity-slider"><input data-id="${region.id}" data-field="fillOpacity" type="range" min="0" max="1" step="0.05" value="${region.fillOpacity}" /></div>
            </div>
          </td>
          <td>
            <input
              data-id="${region.id}"
              data-field="href"
              type="text"
              placeholder="https://... 或 #section"
              value="${escapeHtml(region.href)}"
            />
          </td>
          <td class="delete-col">
            <button class="delete-icon-btn" type="button" data-action="delete" data-id="${region.id}" aria-label="Delete region">
              ${getTrashIconSvg()}
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function toImageCoords(clientX, clientY) {
  const rect = refs.overlaySvg.getBoundingClientRect();
  const relativeX = clientX - rect.left;
  const relativeY = clientY - rect.top;

  const x = (relativeX / rect.width) * appState.image.naturalWidth;
  const y = (relativeY / rect.height) * appState.image.naturalHeight;

  return {
    x: clamp(x, 0, appState.image.naturalWidth),
    y: clamp(y, 0, appState.image.naturalHeight),
  };
}

function startsLinkWithAllowedSchema(value) {
  if (!value) return false;
  if (value.startsWith("#")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeNumericField(field, rawValue) {
  if (["x", "y", "width", "height", "strokeWidth", "fillOpacity"].includes(field)) {
    return Number(rawValue);
  }
  return rawValue;
}

async function loadImage() {
  const url = refs.imageUrl.value.trim();
  if (!isValidImageUrl(url)) {
    setStatus("請輸入有效的 http(s) 圖片 URL。", true);
    return;
  }

  setUiState("loading");
  setStatus("載入中...");
  refs.loadBtn.disabled = true;

  try {
    await new Promise((resolve, reject) => {
      refs.previewImage.onload = resolve;
      refs.previewImage.onerror = reject;
      refs.previewImage.src = url;
    });

    if (!refs.previewImage.naturalWidth || !refs.previewImage.naturalHeight) {
      throw new Error("圖片尺寸讀取失敗");
    }

    appState.image = {
      url,
      naturalWidth: refs.previewImage.naturalWidth,
      naturalHeight: refs.previewImage.naturalHeight,
      loaded: true,
    };

    updateOverlayViewBox();
    appState.regions = [];
    appState.activeRegionId = null;
    renderRegionsTable();
    renderOverlay();

    refs.workspaceSection.classList.remove("hidden");
    setStatus(`已載入 ${appState.image.naturalWidth} x ${appState.image.naturalHeight}`);
    setUiState("ready");
  } catch {
    setUiState("idle");
    setStatus("圖片載入失敗，請確認 URL 可公開存取。", true);
  } finally {
    refs.loadBtn.disabled = false;
  }
}

function handleTableInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
    return;
  }

  const id = target.dataset.id;
  const field = target.dataset.field;
  if (!id || !field) return;

  const region = findRegionById(id);
  if (!region) return;

  region[field] = normalizeNumericField(field, target.value);
  ensureRegionBounds(region);
  renderOverlay();
}

function handleTableClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const actionTarget = target.closest("[data-action]");
  if (!(actionTarget instanceof HTMLElement)) return;

  const action = actionTarget.dataset.action;
  const id = actionTarget.dataset.id;
  if (!action || !id) return;

  if (action === "active") {
    setActiveRegion(id);
    return;
  }

  if (action === "delete") {
    const index = appState.regions.findIndex((region) => region.id === id);
    if (index < 0) return;
    appState.regions.splice(index, 1);

    if (appState.activeRegionId === id) {
      const fallback = appState.regions[Math.max(0, index - 1)] || appState.regions[0] || null;
      appState.activeRegionId = fallback ? fallback.id : null;
    }

    renderRegionsTable();
    renderOverlay();
  }
}

function startDrag(event) {
  if (!appState.activeRegionId || appState.uiState !== "ready") return;

  const activeRegion = findRegionById(appState.activeRegionId);
  if (!activeRegion) return;

  const point = toImageCoords(event.clientX, event.clientY);
  appState.drag = {
    active: true,
    startX: point.x,
    startY: point.y,
  };

  activeRegion.x = point.x;
  activeRegion.y = point.y;
  activeRegion.width = 1;
  activeRegion.height = 1;
  appState.uiState = "dragging";
  renderRegionsTable();
  renderOverlay();
}

function moveDrag(event) {
  if (!appState.drag.active || appState.uiState !== "dragging") return;

  const activeRegion = findRegionById(appState.activeRegionId);
  if (!activeRegion) return;

  const point = toImageCoords(event.clientX, event.clientY);

  const minX = Math.min(appState.drag.startX, point.x);
  const minY = Math.min(appState.drag.startY, point.y);
  const maxX = Math.max(appState.drag.startX, point.x);
  const maxY = Math.max(appState.drag.startY, point.y);

  activeRegion.x = minX;
  activeRegion.y = minY;
  activeRegion.width = Math.max(1, maxX - minX);
  activeRegion.height = Math.max(1, maxY - minY);

  ensureRegionBounds(activeRegion);
  renderRegionsTable();
  renderOverlay();
}

function endDrag() {
  if (!appState.drag.active) return;
  appState.drag.active = false;
  appState.uiState = "ready";
}

function xmlEscape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function generateSvgCode() {
  if (!appState.image.loaded) {
    setStatus("請先載入圖片。", true);
    return "";
  }

  if (appState.regions.length === 0) {
    setStatus("至少新增一個 map 區域。", true);
    return "";
  }

  const width = appState.image.naturalWidth;
  const height = appState.image.naturalHeight;

  const regionsCode = appState.regions
    .map((region) => {
      ensureRegionBounds(region);
      const shapeCode = `    <rect x="${Math.round(region.x)}" y="${Math.round(region.y)}" width="${Math.round(region.width)}" height="${Math.round(region.height)}" fill="${region.fillColor}" fill-opacity="${region.fillOpacity}" stroke="${region.strokeColor}" stroke-width="${region.strokeWidth}"/>`;

      if (startsLinkWithAllowedSchema(region.href)) {
        return [
          `  <a href="${xmlEscape(region.href)}" target="_blank">`,
          shapeCode,
          "  </a>",
        ].join("\n");
      }

      return shapeCode;
    })
    .join("\n\n");

  return [
    `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="max-width: 100%; height: auto;">`,
    `  <image href="${xmlEscape(appState.image.url)}" width="${width}" height="${height}" />`,
    "",
    regionsCode,
    "</svg>",
  ].join("\n");
}

async function copyCode() {
  const text = refs.codeOutput.value;
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    setCopyStatus("已複製到剪貼簿。");
  } catch {
    refs.codeOutput.focus();
    refs.codeOutput.select();
    const ok = document.execCommand("copy");
    setCopyStatus(ok ? "已複製到剪貼簿。" : "複製失敗，請手動選取複製。", !ok);
  }
}

function openCodeModal() {
  const code = generateSvgCode();
  if (!code) return;

  refs.codeOutput.value = code;
  setCopyStatus("");
  refs.codeModal.showModal();
}

function addRegion() {
  if (!appState.image.loaded) {
    setStatus("請先載入圖片再新增區域。", true);
    return;
  }

  const region = createRegion();
  ensureRegionBounds(region);
  appState.regions.push(region);
  appState.activeRegionId = region.id;
  renderRegionsTable();
  renderOverlay();
}

function bindEvents() {
  refs.loadBtn.addEventListener("click", loadImage);

  refs.imageUrl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      loadImage();
    }
  });

  refs.addRegionBtn.addEventListener("click", addRegion);
  refs.generateBtn.addEventListener("click", openCodeModal);
  refs.copyBtn.addEventListener("click", copyCode);
  refs.closeModalBtn.addEventListener("click", () => refs.codeModal.close());

  refs.regionsTbody.addEventListener("input", handleTableInput);
  refs.regionsTbody.addEventListener("click", handleTableClick);

  refs.overlaySvg.addEventListener("mousedown", startDrag);
  window.addEventListener("mousemove", moveDrag);
  window.addEventListener("mouseup", endDrag);

  window.addEventListener("resize", renderOverlay);
}

bindEvents();
renderRegionsTable();
