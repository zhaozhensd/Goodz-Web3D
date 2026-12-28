const glitterDefaults = { liquid_speed: 0.5, glitter_count: 400, glitter_size: 1, glitter_lift: 1 };

function createGlitterControls(container, getViewer, onChange) {
  const labels = {
    en: ["Oil speed", "Glitter count", "Glitter size", "Lift strength"],
    zh: ["油液流速", "亮片数量", "亮片大小", "扬起力度"],
    ja: ["オイルの速さ", "ラメの数", "ラメの大きさ", "舞い上がる強さ"]
  };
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
      if (key === "speed") getViewer().setLiquidSpeed(value);
      else getViewer().setGlitterOptions({ [key]: value });
      onChange?.(field, value);
    };
    return {
      label,
      sync(card) {
        const value = card[field];
        const valid = Number.isFinite(value) && value >= min && value <= max && (key !== "count" || Number.isInteger(value));
        const fallback = key === "speed" ? 1 : glitterDefaults[field];
        input.value = valid ? value : fallback;
        display(valid ? value : fallback);
      }
    };
  });
  return {
    setLanguage(language) {
      const copy = labels[language.slice(0, 2).toLowerCase()] ?? labels.en;
      sliders.forEach(({ label }, i) => { label.textContent = copy[i]; });
    },
    sync(card) {
      sliders.forEach((slider) => slider.sync(card));
    }
  };
}
