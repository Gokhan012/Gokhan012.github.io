import { useSite } from "../../shell/site";
import demoStyles from "../demo.module.css";
import styles from "./TanikodeDemo.module.css";

export default function TanikodeDemo() {
  const { text } = useSite();
  const { steps } = text.portfolio.demos.tanikode;

  return (
    <ol className={`${demoStyles.card} ${styles.steps}`}>
      {steps.map((step) => (
        <li key={step.title}>
          <b>{step.title}</b>
          <span>{step.text}</span>
        </li>
      ))}
    </ol>
  );
}
