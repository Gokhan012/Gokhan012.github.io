import { useSite } from "../../shell/site";

/** Everything below the first screen. */
export function Portfolio() {
  const { text } = useSite();
  return (
    <section id="hak">
      <h2>{text.portfolio.about.title}</h2>
    </section>
  );
}
