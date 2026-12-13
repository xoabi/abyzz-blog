export function TapeIcon() {
  return (
    <svg
      className="tape-icon"
      viewBox="0 0 40 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M2 6 5 3h30l3 3v20l-3 3H5l-3-3ZM7 29l3-7h20l3 7M17 13h6" />
      {[11, 29].map((x) => (
        <g className="tape-reel" key={x}>
          <circle cx={x} cy="13" r="5.5" />
          <path d={`M${x} 8v3m-4 5 2.5-2m5.5 2-2.5-2`} />
        </g>
      ))}
      <path d="M13 26h3m8 0h3" />
    </svg>
  );
}
