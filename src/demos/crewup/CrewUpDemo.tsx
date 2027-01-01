import { useState } from "react";

import { useSite } from "../../shell/site";
import demoStyles from "../demo.module.css";
import styles from "./CrewUpDemo.module.css";
import { calculateDebts } from "./debts";

export default function CrewUpDemo() {
  const { text, language, playSound } = useSite();
  const copy = text.portfolio.demos.crewup;
  const [payers, setPayers] = useState<number[]>(() => copy.expenses.map((item) => item.payer));

  const expenses = copy.expenses.map((item, idx) => ({
    name: item.name,
    amount: item.amount,
    payer: payers[idx] ?? item.payer,
  }));
  // A sum that cannot be divided by three has no end.
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 2, useGrouping: false });
  const { share, transfers } = calculateDebts(copy.people, expenses);

  const selectPayer = (expenseIdx: number, personIdx: number) => {
    setPayers((prev) => prev.map((p, i) => (i === expenseIdx ? personIdx : p)));
    playSound("tik");
  };

  return (
    <div className={demoStyles.card} id="crew">
      <p className={demoStyles.prompt}>{copy.prompt}</p>
      <div id="masraf">
        {expenses.map((expense, expenseIdx) => (
          <div className={styles.row} key={expenseIdx}>
            <b>{expense.name}</b>
            <span>
              {expense.amount} {copy.currency}
            </span>
            <div
              className={styles.payers}
              role="group"
              aria-label={`${expense.name}: ${copy.whoPaid}`}
            >
              {copy.people.map((person, personIdx) => (
                <button
                  key={person}
                  type="button"
                  aria-pressed={expense.payer === personIdx}
                  onClick={() => selectPayer(expenseIdx, personIdx)}
                >
                  {person}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={styles.debts} id="borc" aria-live="polite">
        <p>
          {copy.perPerson} {format.format(share)} {copy.currency}
        </p>
        {transfers.length === 0 ? (
          <p>{copy.settled}</p>
        ) : (
          transfers.map((transfer) => (
            <div
              className={styles.transfer}
              key={`${transfer.from}-${transfer.to}`}
              aria-label={`${transfer.from}, ${transfer.to}: ${format.format(transfer.amount)} ${copy.currency}`}
            >
              <b>{transfer.from}</b>
              <svg viewBox="0 0 40 14" aria-hidden="true">
                <path d="M2 7h34M30 2l6 5-6 5" />
              </svg>
              <b>{transfer.to}</b>
              <span>
                {format.format(transfer.amount)} {copy.currency}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
