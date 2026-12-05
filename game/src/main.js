// WORDMARKET state machine + rules. One job: own the state, price the
// offers, enforce the climb rules, and tell the renderer what changed.
//
// The twist, in one line: every floor, the market offers 3 words — each one
// letter from where you stand, each with a price. Buy the word you climb with.
// - A word's price is the sum of its letters' rarity values (common = 1,
//   rare J/Q/X/Z = 8-10). Buying a word earns its price.
// - One card each floor is the DEAL and pays double. The deal is picked by a
//   fixed hash of the market and the floor, so the same floor always deals
//   the same card.
// - Every offer keeps the summit reachable (checked by BFS), the summit word
//   is always on offer when you stand next to it, and a shortest-path word
//   is always among the three — so the market can never strand you.
// - Every climb costs 1 rope. Rope 0 and you fall. Only buying the summit
//   word finishes the market; summit bonus +25 per rope left.
import { MARKETS, ropeFor, wordPrice } from "./towers.js";
import { WORD_SET } from "./wordbook.js";
import { createRenderer } from "./render.js";
import { stageShot } from "./shots.js";

const LIVES = 3;
const WORD_LEN = 4;
const SCORE_ROPE_LEFT = 25;
const HINT_COST = 10;
const MAX_HINTS = 3;

// Shortest ladder from a word to a target through the wordbook (BFS).
export function bfsPath(start, target) {
  const prev = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const w = queue.shift();
    if (w === target) {
      const path = [];
      let cur = w;
      while (cur) { path.unshift(cur); cur = prev.get(cur); }
      return path;
    }
    for (let i = 0; i < WORD_LEN; i++) {
      for (let c = 65; c <= 90; c++) {
        const ch = String.fromCharCode(c);
        if (ch === w[i]) continue;
        const nw = w.slice(0, i) + ch + w.slice(i + 1);
        if (WORD_SET.has(nw) && !prev.has(nw)) { prev.set(nw, w); queue.push(nw); }
      }
    }
  }
  return null;
}

// Every real word one letter away from the given word.
function neighbours(word) {
  const out = [];
  for (let i = 0; i < WORD_LEN; i++) {
    for (let c = 65; c <= 90; c++) {
      const ch = String.fromCharCode(c);
      if (ch === word[i]) continue;
      const nw = word.slice(0, i) + ch + word.slice(i + 1);
      if (WORD_SET.has(nw)) out.push(nw);
    }
  }
  return out;
}

// Fixed hash of market + floor + word, so the deal is stable per floor.
function dealIndex(marketId, floor, word, count) {
  let h = marketId * 131 + floor * 17;
  for (const ch of word) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % count;
}

export function startGame(els) {
  const renderer = createRenderer(els);
  const s = {
    screen: "title",
    marketIndex: 0,
    market: MARKETS[0],
    floor: 0,
    current: "MINE",
    path: ["MINE"],
    rope: 7,
    ropeMax: 7,
    lives: LIVES,
    score: 0,
    hintsLeft: MAX_HINTS,
    message: "",
    messageKind: "",
    breakdown: [],
    allDone: false,
    cleared: 0,
    clearedSet: [],
    offers: [],
    dealAt: -1,
    hintWord: null,
    bestRoute: 4,
  };

  function say(msg, kind) {
    s.message = msg;
    s.messageKind = kind || "";
  }

  function draw() {
    renderer.render(s);
  }

  // The three offers for the floor: the summit word when adjacent, a
  // shortest-path word, then the priciest reachable neighbours.
  function refreshOffers() {
    const target = s.market.target;
    const shortest = bfsPath(s.current, target);
    s.bestRoute = shortest ? shortest.length - 1 : 0;
    const reach = neighbours(s.current).filter((w) => bfsPath(w, target) !== null);
    const picked = [];
    const take = (w) => { if (w && !picked.includes(w)) picked.push(w); };
    if (reach.includes(target)) take(target);
    if (shortest && shortest.length > 1) take(shortest[1]);
    reach
      .filter((w) => !picked.includes(w))
      .sort((a, b) => wordPrice(b) - wordPrice(a) || (a < b ? -1 : 1))
      .forEach((w) => { if (picked.length < 3) take(w); });
    s.dealAt = picked.length ? dealIndex(s.market.id, s.floor, s.current, picked.length) : -1;
    s.offers = picked.map((w, i) => ({
      word: w,
      price: wordPrice(w),
      deal: i === s.dealAt,
      summit: w === target,
      shortest: shortest && shortest.length > 1 && w === shortest[1],
    }));
    s.hintWord = null;
  }

  function beginMarket(index) {
    s.marketIndex = index;
    s.market = MARKETS[index];
    s.floor = 0;
    s.current = s.market.start;
    s.path = [s.market.start];
    s.rope = ropeFor(s.market);
    s.ropeMax = ropeFor(s.market);
    s.hintsLeft = MAX_HINTS;
    s.screen = "play";
    refreshOffers();
    say(`Buy your way up ${s.market.name}: ${s.market.start} → ${s.market.target}. ${s.market.blurb}`, "info");
    draw();
  }

  // Rope ran out: lose a life and restart the market from its foot.
  function fall() {
    s.lives -= 1;
    if (s.lives <= 0) {
      s.screen = "over";
      draw();
      return;
    }
    say(`Out of rope — you fell! ${s.lives} ${s.lives === 1 ? "life" : "lives"} left.`, "bad");
    s.floor = 0;
    s.current = s.market.start;
    s.path = [s.market.start];
    s.rope = ropeFor(s.market);
    s.hintsLeft = MAX_HINTS;
    refreshOffers();
    draw();
  }

  function summit() {
    const bonus = s.rope * SCORE_ROPE_LEFT;
    s.score += bonus;
    s.cleared += 1;
    if (!s.clearedSet.includes(s.marketIndex)) s.clearedSet.push(s.marketIndex);
    s.breakdown = [
      `${s.market.name} cleared: ${s.market.start} → ${s.market.target}.`,
      `Climbs: ${s.floor} · best route was ${s.market.par} · score ${s.score}.`,
      `Summit bonus +${bonus} for ${s.rope} rope left. Markets cleared: ${s.cleared} of ${MARKETS.length}.`,
    ];
    s.screen = "summit";
    draw();
  }

  function buyOffer(i) {
    if (s.screen !== "play") return;
    const offer = s.offers[i];
    if (!offer) return;
    const earned = offer.price * (offer.deal ? 2 : 1);
    s.floor += 1;
    s.path.push(offer.word);
    s.current = offer.word;
    s.rope -= 1;
    s.score += earned;
    if (offer.word === s.market.target) {
      summit();
      return;
    }
    refreshOffers();
    say(
      offer.deal
        ? `DEAL! ${offer.word} bought for +${earned} (double price). Best route now ${s.bestRoute} climbs.`
        : `${offer.word} bought for +${earned}. Best route now ${s.bestRoute} climbs.`,
      offer.deal ? "deal" : "good",
    );
    if (s.rope <= 0) fall();
    else draw();
  }

  function useHint() {
    if (s.screen !== "play") return;
    if (s.hintsLeft <= 0) {
      say("No hints left on this market.", "bad");
      draw();
      return;
    }
    let best = null;
    for (const o of s.offers) {
      const value = o.price * (o.deal ? 2 : 1);
      if (!best || value > best.price * (best.deal ? 2 : 1)) best = o;
    }
    if (!best) return;
    s.hintsLeft -= 1;
    s.score = Math.max(0, s.score - HINT_COST);
    s.hintWord = best.word;
    say(`Hint (−${HINT_COST}): best value on this floor is ${best.word} at +${best.price * (best.deal ? 2 : 1)}${best.deal ? " (DEAL)" : ""}.`, "info");
    draw();
  }

  function nextMarket() {
    if (s.marketIndex + 1 >= MARKETS.length) {
      s.allDone = true;
      s.screen = "summit";
      s.breakdown = [
        `Every market cleared! All ${MARKETS.length} markets, score ${s.score}.`,
      ];
      draw();
      return;
    }
    beginMarket(s.marketIndex + 1);
  }

  function backToTitle() {
    s.screen = "title";
    s.score = 0;
    s.lives = LIVES;
    s.cleared = 0;
    s.clearedSet = [];
    draw();
  }

  // ---- input: click a card, or press 1/2/3; H hints ----
  document.addEventListener("keydown", (e) => {
    if (s.screen !== "play") return;
    if (e.key === "1" || e.key === "2" || e.key === "3") { buyOffer(Number(e.key) - 1); e.preventDefault(); }
    else if (e.key === "h" || e.key === "H") { useHint(); e.preventDefault(); }
  });

  els.hintBtn.addEventListener("click", useHint);
  els.restartBtn.addEventListener("click", () => beginMarket(s.marketIndex));
  els.nextBtn.addEventListener("click", nextMarket);
  els.againBtn.addEventListener("click", backToTitle);
  els.marketList.querySelectorAll("[data-market]").forEach((btn) => {
    btn.addEventListener("click", () => beginMarket(Number(btn.dataset.market)));
  });
  // Offer cards are rendered by render.js; clicks route through here.
  els.offers.addEventListener("click", (e) => {
    const card = e.target.closest("[data-offer]");
    if (card) buyOffer(Number(card.dataset.offer));
  });

  draw();
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  if (shot) {
    const game = { s, beginMarket, buyOffer, useHint, refreshOffers, draw, say };
    stageShot(game, shot, els);
    draw();
  }
  return { s, beginMarket, buyOffer, useHint };
}
