// Markets: the eight climbs of WORDMARKET. Each market is a start word, a
// summit word and a short blurb. Every path below was BFS-verified against
// the 2,112-word book by check-towers.mjs (4-6 steps each), so every market
// can be finished on its rope.
export const MARKETS = [
  { id: 1, name: "Goldmarket", start: "MINE", target: "GOLD", par: 4,
    blurb: "Buy your way from mine to gold." },
  { id: 2, name: "Coinmarket", start: "COIN", target: "BANK", par: 5,
    blurb: "Trade the coin up to the bank." },
  { id: 3, name: "Moonmarket", start: "MOON", target: "STAR", par: 5,
    blurb: "Sell the moon, buy a star." },
  { id: 4, name: "Dawnmarket", start: "DAWN", target: "DUSK", par: 5,
    blurb: "Trade the whole day, dawn to dusk." },
  { id: 5, name: "Embermarket", start: "FIRE", target: "COAL", par: 5,
    blurb: "Burn the fire down to coal, at market prices." },
  { id: 6, name: "Pondmarket", start: "FROG", target: "TOAD", par: 5,
    blurb: "Hop the pond, frog to toad, one bargain at a time." },
  { id: 7, name: "Cashmarket", start: "CASH", target: "RICH", par: 6,
    blurb: "Turn cash into rich at the word market." },
  { id: 8, name: "Rainmarket", start: "RAIN", target: "SNOW", par: 6,
    blurb: "Let the rain freeze into snow — buy the cold words." },
];

// Rope for a market: par climbs plus three spare ropes for detours.
export function ropeFor(market) {
  return market.par + 3;
}

// Letter values by rarity, Scrabble-style: rare letters pay more.
// A word's price is the sum of its letters' values.
export const LETTER_VALUE = {
  E: 1, A: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
  D: 2, G: 2, B: 3, C: 3, M: 3, P: 3, F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5, J: 8, X: 8, Q: 10, Z: 10,
};

export function wordPrice(word) {
  let total = 0;
  for (const ch of word) total += LETTER_VALUE[ch] || 1;
  return total;
}
