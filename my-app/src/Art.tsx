import {
  Swords,
  Terminal,
  Grid2X2,
  FlaskConical,
  ChartSpline,
} from "lucide-react";
export default function Art({ title, demo }: { title: string; demo: string }) {
  const Icon =
    demo === "interest"
      ? ChartSpline
      : demo === "memory"
        ? Grid2X2
        : demo === "mol"
          ? FlaskConical
          : /fencing/i.test(title)
            ? Swords
            : Terminal;
  return (
    <div aria-hidden className="art">
      {/keyboard/i.test(title) ? (
        <svg viewBox="0 0 300 130">
          <g
            transform="translate(50 50) skewY(-11) skewX(25)"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="var(--paper)"
          >
            <rect width="186" height="81" rx="6" fill="currentColor" />
            <rect y="-5" width="186" height="81" rx="6" />
            {Array.from({ length: 5 }, (_, i) =>
              Array.from({ length: 12 }, (_, j) =>
                i === 4 && j > 2 && j < 9 ? null : (
                  <g
                    key={j}
                    transform={
                      "translate(" + (5 + j * 14.8) + " " + (i * 14.6 - 2) + ")"
                    }
                  >
                    <rect
                      width={i === 4 && j === 2 ? 101 : 12}
                      height="14"
                      rx="2"
                    />
                    <rect
                      width={i === 4 && j === 2 ? 101 : 12}
                      height="11"
                      rx="2"
                      fill={
                        (i === 0 && !j) || (i === 3 && j === 11)
                          ? "currentColor"
                          : "var(--paper)"
                      }
                    />
                  </g>
                ),
              ),
            )}
          </g>
        </svg>
      ) : /note/i.test(title) ? (
        <svg viewBox="0 0 300 130">
          {Array.from({ length: 55 }, (_, i) => {
            const h =
              2 +
              Math.abs(Math.cos(i * 17)) *
                (44 * Math.exp(-((i - 18) ** 2) / 50) +
                  35 * Math.exp(-((i - 37) ** 2) / 37));
            return (
              <path
                key={i}
                d={"M" + (28 + i * 4.5) + " " + (65 - h) + "v" + 2 * h}
                strokeWidth="2.8"
                strokeLinecap="round"
                stroke="currentColor"
              />
            );
          })}
        </svg>
      ) : (
        <Icon size={84} strokeWidth={1.15} />
      )}
    </div>
  );
}
