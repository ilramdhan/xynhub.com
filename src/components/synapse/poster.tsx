/**
 * Two chevrons facing each other across the synaptic gap, for a positioned parent. The arms run far
 * past the drawing, so that their ends stay hidden at any aspect ratio and when the gap closes.
 */
export function SynapsePoster() {
  return (
    <>
      <svg
        viewBox="0 0 390 300"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
        className="absolute inset-0 size-full lg:hidden"
      >
        <g strokeWidth={8} strokeLinejoin="round">
          <path
            className="fill-foreground stroke-foreground"
            d="M-300-230 160 150-300 530h-84L76 150-384-230Z"
          />
          <path
            className="fill-primary stroke-primary"
            d="M690-230 230 150 690 530h84L314 150 774-230Z"
          />
        </g>
        <g className="fill-link">
          <circle cx={183} cy={150} r={3.5} />
          <circle cx={195} cy={150} r={3.5} />
          <circle cx={207} cy={150} r={3.5} />
        </g>
      </svg>
      {/* The narrow drawing would be cut to two triangles here, and this one on a tablet. */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
        className="absolute inset-0 size-full max-lg:hidden"
      >
        <g strokeWidth={20} strokeLinejoin="round">
          <path
            className="fill-foreground stroke-foreground"
            d="M-630-470 650 210-630 890h-250L400 210-880-470Z"
          />
          <path
            className="fill-primary stroke-primary"
            d="M2070-470 790 210 2070 890h250L1040 210 2320-470Z"
          />
        </g>
        <g className="fill-link">
          <circle cx={693} cy={210} r={5} />
          <circle cx={720} cy={210} r={5} />
          <circle cx={747} cy={210} r={5} />
        </g>
      </svg>
    </>
  );
}
