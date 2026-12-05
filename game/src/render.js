// WORDMARKET renderer. One job: turn the state into DOM — HUD numbers,
// the market's floors, the three priced offer cards, the climb path and
// the market list.
import { MARKETS } from "./towers.js";

function ropeSegments(rope, max) {
  let out = "";
  for (let i = 0; i < max; i++) {
    out += `<span class="rope-seg${i < rope ? " on" : ""}"></span>`;
  }
  return out;
}

export function createRenderer(els) {
  function show(screen) {
    for (const [name, el] of Object.entries(els.screens)) {
      el.hidden = name !== screen;
    }
  }

  function renderHud(s) {
    els.score.innerHTML = `<span class="lbl">Score</span><b>${s.score}</b>`;
    const deal = s.offers[s.dealAt];
    els.deal.innerHTML = deal
      ? `<span class="lbl">Deal</span><b>${deal.word} ×2</b>`
      : `<span class="lbl">Deal</span><b>—</b>`;
    els.rope.innerHTML = `<span class="lbl">Rope</span>${ropeSegments(s.rope, s.ropeMax)}<b> ${s.rope}/${s.ropeMax}</b>`;
    els.lives.innerHTML = `<span class="lbl">Lives</span><b>${"♥".repeat(s.lives)}${"♡".repeat(3 - s.lives)}</b>`;
    els.marketName.innerHTML = `<span class="lbl">Market</span><b>${s.market.id}. ${s.market.name}</b>`;
    els.floor.innerHTML = `<span class="lbl">Floor</span><b>${s.floor} / ${s.market.par}</b>`;
    els.route.innerHTML = `<span class="lbl">Best route</span><b>${s.bestRoute} climbs</b>`;
    els.hints.innerHTML = `<span class="lbl">Hints</span><b>${s.hintsLeft}</b>`;
    els.cleared.innerHTML = `<span class="lbl">Markets</span><b>${s.cleared}/8</b>`;
  }

  function renderFloors(s) {
    const rows = [];
    const top = s.market.par;
    for (let f = top; f >= 0; f--) {
      const word = f === 0 ? s.market.start : f === top ? s.market.target : (s.path[f] || "····");
      const cls = ["floor"];
      if (f === s.floor) cls.push("cur");
      if (f === top) cls.push("top");
      const badge = f === top ? `<span class="badge top">★ summit</span>` : "";
      rows.push(`<div class="${cls.join(" ")}"><span class="floor-num">${f}</span><span class="floor-word">${word}</span>${badge}</div>`);
    }
    els.floors.innerHTML = rows.join("");
  }

  function renderOffers(s) {
    els.offers.innerHTML = s.offers.map((o, i) => {
      const cls = ["offer"];
      if (o.deal) cls.push("deal");
      if (o.summit) cls.push("summit-offer");
      const tag = o.summit ? "★ summit word" : o.deal ? "DEAL ×2" : o.shortest ? "shortest route" : "one letter away";
      const hint = s.hintWord === o.word ? " ★ hint" : "";
      const price = o.deal ? o.price * 2 : o.price;
      return `<button class="${cls.join(" ")}" data-offer="${i}"><span class="w">${o.word}</span><span class="p">+${price} points</span><span class="why">${tag}${hint}</span></button>`;
    }).join("");
  }

  function renderSide(s) {
    els.sideList.innerHTML = MARKETS.map((v, i) => {
      const cls = ["market-row"];
      if (i === s.marketIndex) cls.push("cur");
      if (s.clearedSet.includes(i)) cls.push("done");
      const mark = s.clearedSet.includes(i) ? "✓" : i === s.marketIndex ? "▶" : "·";
      return `<div class="${cls.join(" ")}"><span class="mark">${mark}</span><span class="market-body"><span class="nm">${v.id}. ${v.name}</span><span class="meta">${v.start} → ${v.target} · ${v.par} climbs</span></span></div>`;
    }).join("");
  }

  function renderPath(s) {
    const chips = [];
    for (let f = 0; f <= s.market.par; f++) {
      const word = f === 0 ? s.market.start : f === s.market.par ? s.market.target : (s.path[f] || "····");
      const cls = ["chip"];
      if (f < s.floor || (f === s.market.par && s.current === s.market.target)) cls.push("done");
      else if (f === s.floor) cls.push("cur");
      else if (f === s.market.par) cls.push("summit");
      else cls.push("future");
      chips.push(`<span class="${cls.join(" ")}">${f === s.market.par ? "★ " : ""}${word}</span>`);
      if (f < s.market.par) chips.push(`<span class="arrow">→</span>`);
    }
    els.pathChips.innerHTML = chips.join("");
  }

  function render(s) {
    show(s.screen);
    if (s.screen === "title") return;
    if (s.screen === "summit") {
      els.summitTitle.textContent = s.allDone ? "Every market cleared!" : "Market cleared!";
      els.summitBody.innerHTML = s.breakdown.map((line) => `<p>${line}</p>`).join("");
      return;
    }
    if (s.screen === "over") {
      els.overScore.textContent = `Score: ${s.score} · markets cleared: ${s.cleared} of 8.`;
      return;
    }
    renderHud(s);
    renderFloors(s);
    els.nowWord.textContent = s.current;
    els.routeLine.textContent = `Summit ${s.market.target} is ${s.bestRoute} climbs away at best. Buy a word to climb.`;
    renderOffers(s);
    renderSide(s);
    renderPath(s);
    els.msg.textContent = s.message;
    els.msg.className = `msg ${s.messageKind}`;
  }

  return { render };
}
