import { useEffect, useState } from "react";
const mass: Record<string, number> = {
  H: 1.008,
  He: 4.0026,
  Li: 6.94,
  Be: 9.012,
  B: 10.81,
  C: 12.011,
  N: 14.007,
  O: 15.999,
  F: 18.998,
  Ne: 20.18,
  Na: 22.99,
  Mg: 24.305,
  Al: 26.982,
  Si: 28.085,
  P: 30.974,
  S: 32.06,
  Cl: 35.45,
  K: 39.098,
  Ca: 40.078,
  Fe: 55.845,
  Cu: 63.546,
  Zn: 65.38,
};
export function compute(formula: string) {
  let sum = 0;
  const extra = formula.replace(
    /([A-Z][a-z]?)([1-9]\d{0,4})?/g,
    (_, symbol, count) => {
      sum += mass[symbol] * Number(count || 1);
      return "";
    },
  );
  return !extra && sum
    ? sum.toFixed(3) + " g/mol"
    : "Unsupported formula. Try H2O, NaCl or C6H12O6.";
}
function Console() {
  const [history, set] = useState(["> H2O", "18.015 g/mol"]);
  return (
    <form
      className="console"
      onSubmit={(e) => {
        e.preventDefault();
        const field = e.currentTarget.elements.namedItem(
          "formula",
        ) as HTMLInputElement;
        const value = field.value.trim();
        set(
          value === "clear"
            ? []
            : [
                ...history.slice(-8),
                "> " + value,
                value === "help" ? Object.keys(mass).join(" ") : compute(value),
              ],
        );
        field.value = "";
      }}
    >
      <p>
        Enter a formula without parentheses, “help” for elements or “clear”.
      </p>
      <pre aria-live="polite">{history.join("\n")}</pre>
      <input
        name="formula"
        maxLength={100}
        aria-label="Formula"
        placeholder="C6H12O6"
        autoCapitalize="off"
      />
      <button>Run</button>
    </form>
  );
}
function Interest() {
  const [values, set] = useState(["1000", "5", "10"]);
  const [p, r, y] = values.map(Number);
  const money = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  return (
    <div>
      {["Principal ($)", "Annual rate (%)", "Years"].map((name, i) => (
        <label key={name}>
          {name}
          <input
            type="number"
            min="0"
            value={values[i]}
            onChange={(e) =>
              set(values.map((v, j) => (i === j ? e.target.value : v)))
            }
          />
        </label>
      ))}
      <p aria-live="polite">
        {values.every((v) => v && +v >= 0) &&
        Number.isFinite(p * (1 + r / 100) ** y)
          ? "Simple balance " +
            money(p * (1 + (r * y) / 100)) +
            " · Compounded annually " +
            money(p * (1 + r / 100) ** y)
          : "Check your values."}
      </p>
    </div>
  );
}
function Memory() {
  const [pattern, set] = useState<number[]>([]);
  const [step, advance] = useState(-1);
  const [index, choose] = useState(0);
  useEffect(() => {
    if (step < 0 || step >= pattern.length * 2) return;
    const timer = setTimeout(() => advance(step + 1), 350);
    return () => clearTimeout(timer);
  }, [step, pattern]);
  function next() {
    set([...pattern, Math.floor(Math.random() * 4)]);
    advance(0);
    choose(0);
  }
  const ready = step === pattern.length * 2 && step > 0;
  return (
    <div>
      <p aria-live="polite">
        {step < 0
          ? pattern.length
            ? "Missed one! Completed rounds: " + (pattern.length - 1)
            : "Watch the sequence, then repeat it."
          : ready
            ? "Your turn · Round " + pattern.length
            : "Watch…"}
      </p>
      <div className="row">
        {[0, 1, 2, 3].map((n) => (
          <button
            key={n}
            className={step % 2 === 0 && pattern[step / 2] === n ? "lit" : ""}
            disabled={!ready}
            onClick={() => {
              if (pattern[index] !== n) advance(-1);
              else if (index + 1 === pattern.length) next();
              else choose(index + 1);
            }}
          >
            {n + 1}
          </button>
        ))}
        {step < 0 && (
          <button
            onClick={() => {
              set([Math.floor(Math.random() * 4)]);
              advance(0);
              choose(0);
            }}
          >
            Start
          </button>
        )}
      </div>
    </div>
  );
}
export default function Demo({ type }: { type: string }) {
  return (
    <section className="demo">
      <small>Browser demo</small>
      {type === "memory" ? (
        <Memory />
      ) : type === "interest" ? (
        <Interest />
      ) : (
        <Console />
      )}
    </section>
  );
}
