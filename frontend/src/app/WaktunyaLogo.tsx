type LogoProps = {
  className?: string;
  idPrefix?: string;
};

function LogoDefs({ idPrefix }: { idPrefix: string }) {
  return (
    <defs>
      <linearGradient
        id={`${idPrefix}-ring`}
        x1="145"
        y1="15"
        x2="48"
        y2="188"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#38BAAD" />
        <stop offset="0.5" stopColor="#2598A9" />
        <stop offset="1" stopColor="#1E76BC" />
      </linearGradient>
      <linearGradient
        id={`${idPrefix}-w`}
        x1="52"
        y1="95"
        x2="158"
        y2="160"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#33B3A6" />
        <stop offset="0.42" stopColor="#2A9BA6" />
        <stop offset="0.56" stopColor="#2B7CB6" />
        <stop offset="1" stopColor="#2C90A4" />
      </linearGradient>
      <linearGradient
        id={`${idPrefix}-hand`}
        x1="104"
        y1="97"
        x2="133"
        y2="73"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#F7A92F" />
        <stop offset="1" stopColor="#E98124" />
      </linearGradient>
      <linearGradient
        id={`${idPrefix}-pin`}
        x1="154"
        y1="128"
        x2="178"
        y2="186"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#F8B646" />
        <stop offset="1" stopColor="#EE8625" />
      </linearGradient>
      <radialGradient
        id={`${idPrefix}-core`}
        cx="0"
        cy="0"
        r="1"
        transform="translate(164 145) rotate(90) scale(11)"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#FFFCE9" />
        <stop offset="1" stopColor="#FFE6A4" />
      </radialGradient>
    </defs>
  );
}

function LogoMarkContents({ idPrefix }: { idPrefix: string }) {
  return (
    <>
      <ellipse cx="168" cy="182" rx="23" ry="10" fill="#F29A2E" opacity="0.16" />
      <circle
        cx="100"
        cy="100"
        r="88"
        stroke={`url(#${idPrefix}-ring)`}
        strokeWidth="11"
      />
      <g stroke="#174B82" strokeWidth="5.6" strokeLinecap="round">
        <line x1="100" y1="24" x2="100" y2="41" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(30 100 100)" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(60 100 100)" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(90 100 100)" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(180 100 100)" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(240 100 100)" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(270 100 100)" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(300 100 100)" />
        <line x1="100" y1="24" x2="100" y2="41" transform="rotate(330 100 100)" />
      </g>
      <g
        stroke={`url(#${idPrefix}-w)`}
        strokeWidth="14.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M53 96L77 156L105 114" />
        <path d="M113 117L128 156L157 95" />
      </g>
      <path d="M102 97L129 70L134 76L107 105Z" fill={`url(#${idPrefix}-hand)`} />
      <circle cx="101" cy="101" r="10.5" fill={`url(#${idPrefix}-hand)`} />
      <circle cx="101" cy="101" r="4" fill="#FFF9E8" />
      <path
        d="M166 126C153.6 126 143.5 136.1 143.5 148.5C143.5 163.5 155.5 173.5 166 189C176.5 173.5 188.5 163.5 188.5 148.5C188.5 136.1 178.4 126 166 126Z"
        fill={`url(#${idPrefix}-pin)`}
      />
      <circle cx="166" cy="148.5" r="10" fill={`url(#${idPrefix}-core)`} />
    </>
  );
}

export function WaktunyaMark({
  className,
  idPrefix = "wtm",
}: LogoProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
    >
      <LogoDefs idPrefix={idPrefix} />
      <LogoMarkContents idPrefix={idPrefix} />
    </svg>
  );
}

export default function WaktunyaLogo({
  className,
  idPrefix = "wtl",
}: LogoProps) {
  return (
    <svg
      aria-label="waktunya — part of bikinevents"
      className={className}
      fill="none"
      role="img"
      viewBox="0 0 840 460"
      xmlns="http://www.w3.org/2000/svg"
    >
      <LogoDefs idPrefix={idPrefix} />
      <g transform="translate(320 0)">
        <LogoMarkContents idPrefix={idPrefix} />
      </g>
      <text
        fill="#0F4E7D"
        fontFamily="Quicksand, 'Trebuchet MS', Arial, sans-serif"
        fontSize="168"
        fontWeight="700"
        letterSpacing="-4"
        textAnchor="middle"
        x="420"
        y="345"
      >
        waktunya
      </text>
      <text
        fill="#2F3438"
        fontFamily="Lato, 'DM Sans', Arial, sans-serif"
        fontSize="46"
        fontWeight="500"
        letterSpacing="0.3"
        textAnchor="middle"
        x="420"
        y="425"
      >
        part of bikinevents
      </text>
    </svg>
  );
}
