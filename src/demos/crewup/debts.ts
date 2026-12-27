export interface ExpenseItem {
  amount: number;
  payer: number;
}

export interface DebtTransfer {
  from: string;
  to: string;
  amount: number;
}

export interface DebtSummary {
  share: number;
  transfers: DebtTransfer[];
}

/** Splits total expenses equally and calculates the minimal set of transfers. */
export function calculateDebts(
  people: readonly string[],
  expenses: readonly ExpenseItem[],
): DebtSummary {
  if (people.length === 0) {
    return { share: 0, transfers: [] };
  }

  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const share = total / people.length;
  const balances = people.map(
    (_, personIndex) =>
      expenses.reduce((sum, item) => sum + (item.payer === personIndex ? item.amount : 0), 0) -
      share,
  );

  const transfers: DebtTransfer[] = [];
  for (;;) {
    let minIndex = 0;
    let maxIndex = 0;
    for (let i = 1; i < balances.length; i++) {
      if ((balances[i] ?? 0) < (balances[minIndex] ?? 0)) minIndex = i;
      if ((balances[i] ?? 0) > (balances[maxIndex] ?? 0)) maxIndex = i;
    }
    const minBalance = balances[minIndex] ?? 0;
    const maxBalance = balances[maxIndex] ?? 0;
    const amount = Math.min(-minBalance, maxBalance);
    if (amount < 1) break;

    balances[minIndex] = minBalance + amount;
    balances[maxIndex] = maxBalance - amount;
    transfers.push({
      from: people[minIndex] ?? "",
      to: people[maxIndex] ?? "",
      amount,
    });
  }

  return { share, transfers };
}
