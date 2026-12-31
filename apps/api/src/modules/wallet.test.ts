import { describe, expect, it, vi } from "vitest";
import { settleStakes } from "./wallet";
import type { AccountTx } from "../infrastructure/session-transaction";
function fixture(scores: number[], claimed = 1) {
  const logins = ["a", "b", "c"];
  const stakes = scores.map((_, i) => ({ login: logins[i], amount: 100 }));
  const tx = {
    match: {
      findUnique: vi.fn().mockResolvedValue({
        stakes,
        players: scores.map((score, i) => ({ login: logins[i], score })),
        finishedAt: new Date(),
        stakesSettledAt: null,
      }),
      updateMany: vi.fn().mockResolvedValue({ count: claimed }),
    },
    matchStake: { update: vi.fn() },
    wallet: { update: vi.fn() },
  };
  return { tx, client: tx as unknown as AccountTx };
}
describe("règlement des mises", () => {
  it("attribue toute la cagnotte au gagnant", async () => {
    const { tx, client } = fixture([100, 200, 0]);
    await settleStakes(client, "match");
    expect(tx.wallet.update).toHaveBeenCalledTimes(1);
    expect(tx.wallet.update).toHaveBeenCalledWith({
      where: { login: "b" },
      data: { balance: { increment: 300 } },
    });
  });
  it("partage exactement la cagnotte en cas d'égalité", async () => {
    const { tx, client } = fixture([200, 200, 0]);
    await settleStakes(client, "match");
    expect(tx.wallet.update).toHaveBeenCalledTimes(2);
    expect(tx.wallet.update).toHaveBeenCalledWith({
      where: { login: "a" },
      data: { balance: { increment: 150 } },
    });
    expect(tx.wallet.update).toHaveBeenCalledWith({
      where: { login: "b" },
      data: { balance: { increment: 150 } },
    });
  });
  it("rembourse tous les joueurs si aucun ne marque", async () => {
    const { tx, client } = fixture([0, 0, 0]);
    await settleStakes(client, "match");
    expect(tx.wallet.update).toHaveBeenCalledTimes(3);
    for (const login of ["a", "b", "c"])
      expect(tx.wallet.update).toHaveBeenCalledWith({
        where: { login },
        data: { balance: { increment: 100 } },
      });
  });
  it("ne crédite pas deux fois un règlement", async () => {
    const { tx, client } = fixture([0, 100], 0);
    await settleStakes(client, "match");
    expect(tx.wallet.update).not.toHaveBeenCalled();
  });
});
