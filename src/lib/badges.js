/* Achievement badges, worked out from the two numbers the server
   keeps for every student: completed trades and average rating.
   Nothing extra is stored, and nobody can award themselves one. */

const GOOD_RATING = 4.5;

export function badgesFor(person) {
  const trades = typeof person?.trades === "number" ? person.trades : 0;
  const rating = typeof person?.rating === "number" ? person.rating : null;
  const trusted = trades >= 3 && rating !== null && rating >= GOOD_RATING;

  return [
    {
      key: "first", label: "First swap", icon: "swap", earned: trades >= 1,
      hint: trades >= 1 ? "You finished your first trade." : "Complete 1 trade to earn this.",
    },
    {
      key: "regular", label: "Regular", icon: "repeat", earned: trades >= 3,
      hint: trades >= 3 ? "3 or more completed trades." : (3 - trades) + " more " + (3 - trades === 1 ? "trade" : "trades") + " to earn this.",
    },
    {
      key: "trusted", label: "Trusted", icon: "shield", earned: trusted,
      hint: trusted ? "Rated 4.5 or higher over 3+ trades." : "Reach 3 trades with a rating of 4.5 or higher.",
    },
    {
      key: "star", label: "Campus star", icon: "star", earned: trades >= 10 && rating !== null && rating >= GOOD_RATING,
      hint: trades >= 10 && rating !== null && rating >= GOOD_RATING ? "10+ trades and a rating of 4.5 or higher." : "Reach 10 trades with a rating of 4.5 or higher.",
    },
  ];
}

/* The one badge worth showing next to someone's name on the Board. */
export function topBadge(person) {
  const earned = badgesFor(person).filter((b) => b.earned);
  return earned.length > 0 && earned.some((b) => b.key === "trusted" || b.key === "star")
    ? earned[earned.length - 1]
    : null;
}
