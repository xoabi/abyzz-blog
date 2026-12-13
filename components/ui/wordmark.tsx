import "./wordmark.css";

// Hand-lettered on a 100-unit baseline. The double z shares a diagonal cut.
const letters = [
  "M7 30H66L78 42V100H17L2 85V68L15 55H52V49H7ZM28 72V81H52V72Z",
  "M85 6H111V30H148L162 44V85L147 100H85ZM111 51V79H136V51Z",
  "M169 30H195V78H219V30H245V110L229 126H173V106H219V98H184L169 83Z",
  "M252 30H326V48L288 80H326V100H252V82L290 50H252Z",
  "M333 30H407V48L369 80H407V100H333V82L371 50H333Z",
];

export function Wordmark() {
  return (
    <svg
      className="wordmark"
      viewBox="0 0 428 132"
      aria-hidden="true"
      fillRule="evenodd"
    >
      <g transform="translate(17 0) skewX(-9)">
        {letters.map((d, index) => (
          <g key={d} style={{ animationDelay: index * 75 + "ms" }}>
            <path d={d} pathLength="1" />
          </g>
        ))}
        <path
          className="register"
          d="M252 106H283L263 126H252ZM291 106H306L286 126H271Z"
        />
      </g>
    </svg>
  );
}
