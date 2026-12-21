import { CINEMATIC_LOCATIONS, MESSAGE_PROGRESS } from './constants.js'
import { Engine } from './Engine.js'
import { EngineClassic, canUseWebGPU } from './EngineClassic.js'

function getTimezoneOffset(id) {
  switch (id) {
    case "london":
      return 0;
    case "paris":
    case "berlin":
    case "rome":
    case "madrid":
    case "vienna":
    case "amsterdam":
      return 1;
    case "bucharest":
    case "athens":
      return 2;
    case "dubai":
      return 4;
    case "new_york":
      return -5;
    case "chicago":
      return -6;
    case "los_angeles":
      return -8;
    case "shanghai":
      return 8;
    case "tokyo":
      return 9;
    case "sydney":
      return 10;
    default:
      return 0;
  }
}
function formatLatLong(lat, lng) {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}\xB0 ${latDir}, ${Math.abs(lng).toFixed(2)}\xB0 ${lngDir}`;
}
export function mountGlobeApp({
  canvas,
  hudContainer,
  loaderEl,
  progressValEl,
  messageValEl,
  progressBarEl,
  onMoonChange,
  onEarthLabels
}) {
  if (!canvas) {
    throw new Error('Globe canvas element is required.')
  }
  // 标签避让所需的尺寸与状态。
  // 标签内容（城市名 + 经纬度 + 时间）宽度基本固定，所以尺寸只测一次缓存起来，
  // 每帧只做十几个盒子的两两比较，不触发强制重排。
  const LABEL_OFFSET = 16; // 与下方 transform 里的水平偏移保持一致
  const LABEL_GAP = 6; // 两个标签之间至少留出的空隙（px）
  const labelSizes = new Map();
  const placedLastFrame = new Set();

  function measureLabelSizes() {
    for (const loc of CINEMATIC_LOCATIONS) {
      const el = document.getElementById(`label-${loc.id}`);
      if (!el) continue;
      const prevDisplay = el.style.display;
      el.style.display = "block";
      labelSizes.set(loc.id, { w: el.offsetWidth || 0, h: el.offsetHeight || 0 });
      el.style.display = prevDisplay;
    }
  }

  if (hudContainer) {
    hudContainer.innerHTML = "";
    for (const loc of CINEMATIC_LOCATIONS) {
      const beaconEl = document.createElement("div");
      beaconEl.id = `beacon-${loc.id}`;
      beaconEl.className = "beacon-point";
      beaconEl.innerHTML = `
        <div class="beacon-core"></div>
        <div class="beacon-ping"></div>
        <div class="beacon-ring"></div>
      `;
      hudContainer.appendChild(beaconEl);
      const labelEl = document.createElement("div");
      labelEl.id = `label-${loc.id}`;
      labelEl.className = "label-box";
      labelEl.innerHTML = `
        <div id="label-align-${loc.id}" class="label-align label-align-start">
          <div class="label-title">${loc.name.split(",")[0]}</div>
          <div class="label-sub">
            <span>${formatLatLong(loc.lat, loc.lng)}</span>
            <span class="label-dot">\u2022</span>
            <span id="time-${loc.id}">00:00:00</span>
          </div>
        </div>
      `;
      hudContainer.appendChild(labelEl);
    }
  }

  // 标签落地后量一次尺寸；字体晚于首屏加载时宽度会变，等 fonts.ready 再量一次；
  // 窗口尺寸变化会让标签左右翻转，也重新量。
  measureLabelSizes();
  if (document.fonts?.ready) {
    document.fonts.ready.then(measureLabelSizes).catch(() => {});
  }
  window.addEventListener("resize", measureLabelSizes);

  let currentProgress = 0;
  let targetProgress = 10;
  const updateTimes = () => {
    const d = /* @__PURE__ */ new Date();
    const utc = d.getTime() + d.getTimezoneOffset() * 6e4;
    for (const loc of CINEMATIC_LOCATIONS) {
      const offset = getTimezoneOffset(loc.id);
      const local = new Date(utc + 36e5 * offset);
      const timeStr = local.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      });
      const el = document.getElementById(`time-${loc.id}`);
      if (el) {
        el.textContent = timeStr;
      }
    }
  };
  updateTimes();
  const updateProgressUI = (val) => {
    const rounded = Math.floor(val);
    if (progressValEl) progressValEl.textContent = String(rounded);
    if (progressBarEl) progressBarEl.style.width = `${rounded}%`;
  };
  const tickInterval = setInterval(() => {
    if (currentProgress < targetProgress + 15 && currentProgress < 95) {
      currentProgress += Math.random() * 2;
      updateProgressUI(currentProgress);
    }
  }, 150);
  const onProgress = (msg) => {
    if (messageValEl) messageValEl.textContent = msg;
    if (MESSAGE_PROGRESS[msg] !== void 0) {
      targetProgress = MESSAGE_PROGRESS[msg];
      if (targetProgress > currentProgress) {
        currentProgress = targetProgress;
        updateProgressUI(currentProgress);
      }
    }
  };
  const onLoad = () => {
    clearInterval(tickInterval);
    targetProgress = 100;
    currentProgress = 100;
    updateProgressUI(100);
    if (messageValEl) messageValEl.textContent = "Loading Complete";
    setTimeout(() => {
      if (loaderEl) {
        loaderEl.style.opacity = "0";
        loaderEl.style.filter = "blur(10px)";
        loaderEl.style.pointerEvents = "none";
        setTimeout(() => {
          loaderEl.style.display = "none";
        }, 1200);
      }
    }, 200);
  };

  /**
   * 贪心避让：按权重从高到低依次落位，与已落位的标签相交就整条隐藏。
   *
   * 权重取 opacity，并给「上一帧已显示」的标签 +0.15 的加成——没有这个加成，
   * 两个相邻城市（比如芝加哥和纽约）在 opacity 接近时会每帧互换胜负，标签闪烁。
   * 圆点 beacon 不受影响，仍然全部显示，所以隐藏标签不会让人丢失位置信息。
   */
  function layoutLabels(locations, width) {
    const candidates = [];
    for (const loc of locations) {
      if (loc.kind === "moon") continue;
      if (!loc.visible || loc.opacity < 0.05) continue;
      const size = labelSizes.get(loc.id);
      if (!size || !size.w) continue;
      const isLeft = loc.x < width / 2;
      candidates.push({
        id: loc.id,
        x: isLeft ? loc.x - LABEL_OFFSET - size.w : loc.x + LABEL_OFFSET,
        y: loc.y - size.h / 2,
        w: size.w,
        h: size.h,
        score: loc.opacity + (placedLastFrame.has(loc.id) ? 0.15 : 0)
      });
    }

    candidates.sort((a, b) => b.score - a.score);

    const placed = [];
    const shown = new Set();
    for (const c of candidates) {
      const collides = placed.some(
        (p) =>
          c.x < p.x + p.w + LABEL_GAP &&
          p.x < c.x + c.w + LABEL_GAP &&
          c.y < p.y + p.h + LABEL_GAP &&
          p.y < c.y + c.h + LABEL_GAP
      );
      if (collides) continue;
      placed.push(c);
      shown.add(c.id);
    }

    placedLastFrame.clear();
    for (const id of shown) placedLastFrame.add(id);
    return shown;
  }

  const handleLocationsUpdate = (locations) => {
    onEarthLabels?.(locations)
    const width = window.innerWidth;
    const shownLabels = layoutLabels(locations, width);
    for (const loc of locations) {
      if (loc.kind === 'moon') continue
      const beaconEl = document.getElementById(`beacon-${loc.id}`);
      const labelEl = document.getElementById(`label-${loc.id}`);
      if (beaconEl) {
        if (loc.visible && loc.opacity >= 0.05) {
          beaconEl.style.transform = `translate3d(${loc.x}px, ${loc.y}px, 0) translate(-50%, -50%)`;
          beaconEl.style.opacity = String(loc.opacity);
          beaconEl.style.display = "flex";
        } else {
          beaconEl.style.display = "none";
        }
      }
      if (labelEl) {
        if (shownLabels.has(loc.id)) {
          const isLeft = loc.x < width / 2;
          labelEl.style.transform = `translate3d(${loc.x}px, ${loc.y}px, 0) ${isLeft ? "translate(calc(-100% - 16px), -50%)" : "translate(16px, -50%)"}`;
          labelEl.style.opacity = String(loc.opacity);
          labelEl.style.display = "block";
          const alignEl = document.getElementById(`label-align-${loc.id}`);
          if (alignEl) {
            if (isLeft) {
              alignEl.className = "label-align label-align-end";
            } else {
              alignEl.className = "label-align label-align-start";
            }
          }
        } else {
          labelEl.style.display = "none";
        }
      }
    }
    const activeIds = new Set(locations.filter((l) => l.kind !== 'moon').map((l) => l.id));
    for (const loc of CINEMATIC_LOCATIONS) {
      if (!activeIds.has(loc.id)) {
        const beaconEl = document.getElementById(`beacon-${loc.id}`);
        const labelEl = document.getElementById(`label-${loc.id}`);
        if (beaconEl) beaconEl.style.display = "none";
        if (labelEl) labelEl.style.display = "none";
      }
    }
  };
  const intervals = []
  intervals.push(setInterval(updateTimes, 1000))
  intervals.push(tickInterval)

  let activeEngine = null
  let useCinematic = false

  function bindEngine(engine) {
    engine.onLocationsUpdate = handleLocationsUpdate
    engine.onMoonChange = onMoonChange || null
    return engine
  }

  // 加载超时兜底：WebGPU 引擎在 WebGL2 后端下 compileAsync 可能永不 resolve，
  // 宁可退回稳定的经典 WebGL，也不能让用户永远卡在启动画面。
  function initWithTimeout(engine, ms) {
    return Promise.race([
      engine.init(onProgress),
      new Promise((_, reject) => setTimeout(() => reject(new Error('engine init timeout')), ms))
    ])
  }

  const startEngine = async () => {
    // ?cinematic=1 可强制走 WebGPU 电影级引擎（调试用）；默认走实测 adapter 的结果
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    const forceCinematic = params?.get('cinematic') === '1'
    useCinematic = forceCinematic || (await canUseWebGPU())
    activeEngine = bindEngine(useCinematic ? new Engine(canvas) : new EngineClassic(canvas))
    console.info(`[globe] renderer mode: ${useCinematic ? 'WebGPU cinematic' : 'WebGL classic'}`)

    try {
      await initWithTimeout(activeEngine, 20000)
      onLoad()
    } catch (err) {
      console.error('Engine init error:', err)
      if (useCinematic) {
        console.warn('[globe] cinematic failed, retrying WebGL classic')
        try {
          activeEngine.dispose()
        } catch (_) {
          /* ignore */
        }
        activeEngine = bindEngine(new EngineClassic(canvas))
        try {
          await initWithTimeout(activeEngine, 20000)
        } catch (e2) {
          console.error('Classic engine init error:', e2)
        }
      }
      onLoad()
    }
  }

  startEngine()

  const dispose = () => {
    intervals.forEach((id) => clearInterval(id))
    activeEngine?.dispose()
  }

  return {
    get engine() {
      return activeEngine
    },
    dispose,
    enterMoon: () => activeEngine?.enterMoon?.(),
    exitMoon: (instant) => activeEngine?.exitMoon?.(instant),
    // 进入太空时暂停地球引擎渲染，返回地球时恢复——避免两套 WebGL 上下文同时满帧运行。
    pause: () => activeEngine?.pause?.(),
    resume: () => activeEngine?.resume?.()
  }
}