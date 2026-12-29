const glitterDefaults = { liquid_speed: 0.5, glitter_count: 400, glitter_size: 1, glitter_lift: 1 };
const rainDefaults = {
  front: { speed: 0.5, count: 50, size: 1, lift: 0.2 },
  rear: { speed: 1.2, count: 7200, size: 1, lift: 0.2 }
};
const glitterStyles = {
  sakura: { id: 16, name: "樱花幻彩", count: 10500, max: 15000 },
  rain: { id: 17, name: "雨幕流麻", count: rainDefaults.front.count + rainDefaults.rear.count, max: 10000 }
};

function makeGlitterCard(style) {
  const { id, name, count } = glitterStyles[style];
  const rain = style === "rain";
  const dir = "./assets/demo/liquid-glitter/";
  return {
    id, name,
    type: "liquid_glitter",
    liquid_style: style,
    base_img_ui: dir + (rain ? "rain-thumbnail.webp" : "thumbnail.webp"),
    main_texture: dir + (rain ? "rain-portrait.webp" : "portrait.webp"),
    main_texture_back: dir + (rain ? "rain-garden.webp" : "sakura.webp"),
    ...(rain ? {
      rain_front: { ...rainDefaults.front },
      rain_rear: { ...rainDefaults.rear }
    } : { ...glitterDefaults, liquid_speed: 1, glitter_count: count })
  };
}

function createGlitterControls(container, getViewer, onChange) {
  const labels = {
    en: ["Oil speed", "Glitter count", "Glitter size", "Lift strength", "Invert", "Shake", "Front · Foil", "Rear · Glitter"],
    zh: ["油液流速", "亮片数量", "亮片大小", "扬起力度", "倒置", "摇一摇", "前腔 · 碎箔", "后腔 · 细闪"],
    ja: ["オイルの速さ", "ラメの数", "ラメの大きさ", "舞い上がる強さ", "上下反転", "振る", "手前・箔片", "奥・細ラメ"]
  };
  const chambers = document.createElement("div");
  chambers.className = "rain-chambers";
  chambers.innerHTML = `<button type="button" data-chamber="front"></button>
    <button type="button" data-chamber="rear"></button>`;
  container.append(chambers);
  const [front, rear] = chambers.children;
  let chamber = null;
  let edits;
  const actions = document.createElement("div");
  actions.className = "glitter-actions";
  actions.innerHTML = `<button type="button" data-invert></button>
    <button type="button" data-shake></button>`;
  const [invert, shake] = actions.children;
  invert.onclick = () => getViewer().invertLiquidGlitter();
  shake.onclick = () => getViewer().shakeLiquidGlitter();
  const sliders = [
    ["liquid-speed", 0.25, 2, 0.05],
    ["glitter-count", 50, 1000, 1],
    ["glitter-size", 0.5, 2, 0.05],
    ["glitter-lift", 0, 2, 0.05]
  ].map(([id, min, max, step]) => {
    const key = id.split("-")[1];
    const field = id.replace("-", "_");
    const row = document.createElement("div");
    row.innerHTML = `<label id="${key}-label" for="${id}"></label>
      <output id="${key}-value" for="${id}"></output>
      <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" />`;
    container.append(row);
    const [label, output, input] = row.children;
    function display(value) {
      output.value = key === "count" ? value : value.toFixed(2) + "×";
    }
    input.oninput = () => {
      const value = input.valueAsNumber;
      display(value);
      if (chamber) {
        getViewer().setRainChamber(chamber, { [key]: value });
        edits[chamber][key] = value;
      } else if (key === "speed") getViewer().setLiquidSpeed(value);
      else getViewer().setGlitterOptions({ [key]: value });
      onChange?.(chamber ? key : field, value, chamber);
    };
    function valid(value, lower, upper) {
      return Number.isFinite(value) && value >= lower && value <= upper && (key !== "count" || Number.isInteger(value));
    }
    return {
      label,
      sync(card, style) {
        const upper = key === "count" ? style?.max ?? max : max;
        const fallback = key === "count" ? style?.count ?? glitterDefaults.glitter_count
          : rainDefaults[chamber]?.[key] ?? 1;
        let value = valid(card[field], min, upper) ? card[field] : fallback;
        if (key === "count") {
          input.min = chamber ? 0 : min;
          input.max = chamber === "front" ? 256 : upper;
          if (chamber) {
            const shards = Math.max(1, Math.round(value * rainDefaults.front.count / style.count));
            value = chamber === "front" ? shards : value - shards;
          }
        }
        if (chamber) {
          const override = edits[chamber][key] ?? card["rain_" + chamber]?.[key];
          if (valid(override, Number(input.min), Number(input.max))) value = override;
        }
        input.value = value;
        display(value);
      }
    };
  });
  container.append(actions);
  return {
    setLanguage(language) {
      const copy = labels[language.slice(0, 2).toLowerCase()] ?? labels.en;
      sliders.forEach(({ label }, i) => { label.textContent = copy[i]; });
      invert.textContent = copy[4];
      shake.textContent = copy[5];
      front.textContent = copy[6];
      rear.textContent = copy[7];
    },
    sync(card) {
      const style = Object.hasOwn(glitterStyles, card.liquid_style) ? glitterStyles[card.liquid_style] : null;
      actions.hidden = !style;
      chambers.hidden = style !== glitterStyles.rain;
      edits = { front: {}, rear: {} };
      function select(side) {
        chamber = side;
        front.setAttribute("aria-pressed", String(side === "front"));
        rear.setAttribute("aria-pressed", String(side === "rear"));
        sliders.forEach((slider) => slider.sync(card, style));
      }
      front.onclick = () => select("front");
      rear.onclick = () => select("rear");
      select(chambers.hidden ? null : chamber ?? "front");
    }
  };
}
