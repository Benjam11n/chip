const HAND_RANKS = [
  ["Royal flush", "A♠ K♠ Q♠ J♠ 10♠"],
  ["Straight flush", "9♥ 8♥ 7♥ 6♥ 5♥"],
  ["Four of a kind", "Q♣ Q♦ Q♥ Q♠ 4♦"],
  ["Full house", "J♠ J♥ J♦ 8♣ 8♥"],
  ["Flush", "A♦ J♦ 8♦ 6♦ 2♦"],
  ["Straight", "10♣ 9♦ 8♠ 7♥ 6♣"],
  ["Three of a kind", "7♣ 7♦ 7♠ K♥ 3♣"],
  ["Two pair", "A♣ A♥ 9♠ 9♦ 5♣"],
  ["Pair", "K♦ K♣ J♠ 8♥ 3♦"],
  ["High card", "A♥ Q♣ 9♦ 6♠ 3♥"],
] as const;

export function HandRanksTab() {
  return (
    <ol className="divide-y divide-line">
      {HAND_RANKS.map(([name, cards]) => (
        <li className="flex items-center justify-between gap-4 py-2.5" key={name}>
          <span className="font-medium">{name}</span>
          <span className="flex gap-1.5 text-sm font-semibold whitespace-nowrap">
            {cards.split(" ").map((card) => (
              <span className={/[♥♦]/.test(card) ? "text-heart" : ""} key={card}>
                {card}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ol>
  );
}
