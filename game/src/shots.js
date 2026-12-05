// Screenshot staging: ?shot=<name> puts the game into a fixed, readable
// state for the cover and the other shots, then sets window.__shotReady.
// The states are reached through the real game logic (buyOffer, useHint),
// never by faking a screenshot — the shots show real play.
export function stageShot(game, name, els) {
  const done = () => { window.__shotReady = true; };
  if (name === "title") {
    done();
    return;
  }
  if (name === "market") {
    // Buy the first offer on Goldmine: the priced cards and the deal tag
    // are live, and the score already shows the first purchase.
    game.beginMarket(0);
    game.buyOffer(0);
    game.say("Bought a word — the market deals three fresh cards every floor.", "good");
    game.draw();
    done();
    return;
  }
  if (name === "deal") {
    // Buy the deal card on Goldmine: double price lands in the score.
    game.beginMarket(0);
    const dealAt = game.s.dealAt;
    game.buyOffer(dealAt);
    game.say("DEAL! Double price on the first buy — deals change every floor.", "deal");
    game.draw();
    done();
    return;
  }
  if (name === "summit") {
    // Buy through Goldmine to the summit: always pick the summit word when
    // it is on offer, else the shortest-route card.
    game.beginMarket(0);
    for (let step = 0; step < 6; step++) {
      const offers = game.s.offers;
      const summitAt = offers.findIndex((o) => o.summit);
      const shortAt = offers.findIndex((o) => o.shortest);
      const pick = summitAt >= 0 ? summitAt : shortAt >= 0 ? shortAt : 0;
      game.buyOffer(pick);
      if (game.s.screen !== "play") break;
    }
    done();
    return;
  }
  done();
}
