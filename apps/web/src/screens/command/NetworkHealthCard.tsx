import { useGetNetworkHealth, type NetworkHealthBranchesItem } from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { Card, SectionHeader } from '@hospimind/ui-web';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

const WIDTH = 380;
const HEIGHT = 270;
const CENTRE = { x: WIDTH / 2, y: 122 };
/** Branches sit on an oval, so six labels fit without touching. */
const RADIUS = { x: 132, y: 90 };

export function NetworkHealthCard() {
  const query = useGetNetworkHealth();
  if (!query.data) return <CardFallback query={query} className="min-h-88" />;
  const { branches } = query.data;
  return (
    <Card className="flex flex-col">
      <SectionHeader title={strings.network.title} aside={strings.network.aside(branches.length)} />
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="m-auto w-full max-w-105"
        role="group"
        aria-label={strings.network.chartLabel}
      >
        <defs>
          <radialGradient id="hub-glow" className="text-teal-500">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.7" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={CENTRE.x} cy={CENTRE.y} r="80" className="fill-none stroke-line-subtle" />
        <circle cx={CENTRE.x} cy={CENTRE.y} r="62" fill="url(#hub-glow)" />
        {branches.map((branch, index) => (
          <BranchNode key={branch.branchId} branch={branch} turn={index / branches.length} />
        ))}
        <Hub />
      </svg>
    </Card>
  );
}

/** `turn` is how far round the oval the branch sits: 0 is the top, 0.5 the bottom. */
function BranchNode({ branch, turn }: { branch: NetworkHealthBranchesItem; turn: number }) {
  const angle = (turn - 0.25) * 2 * Math.PI;
  const x = CENTRE.x + RADIUS.x * Math.cos(angle);
  const y = CENTRE.y + RADIUS.y * Math.sin(angle);
  const colour = branch.tone === 'warning' ? 'text-orange-400' : 'text-teal-400';
  // The outline in the card's colour keeps the words readable where a line passes behind them.
  const text = 'stroke-surface-card [paint-order:stroke]';
  return (
    <g className={colour} textAnchor="middle">
      <line
        x1={CENTRE.x}
        y1={CENTRE.y}
        x2={x}
        y2={y}
        stroke="currentColor"
        strokeOpacity="0.6"
        strokeDasharray="3 3"
      />
      <circle cx={x} cy={y} r="17" className="fill-surface-card" />
      <circle cx={x} cy={y} r="17" fill="currentColor" fillOpacity="0.18" stroke="currentColor" />
      <circle cx={x} cy={y} r="4" fill="currentColor" />
      <text
        x={x}
        y={y + 30}
        fontSize="10"
        strokeWidth="4"
        className={`${text} fill-ink-primary font-semibold`}
      >
        {branch.name}
      </text>
      <text
        x={x}
        y={y + 42}
        fontSize="10"
        strokeWidth="4"
        className={`${text} font-medium`}
        fill="currentColor"
      >
        {formatPercent(branch.occupancyPct)}
      </text>
    </g>
  );
}

function Hub() {
  return (
    <g transform={`translate(${CENTRE.x - 25} ${CENTRE.y - 25})`} aria-hidden="true">
      <rect width="50" height="50" rx="13" className="fill-teal-900 stroke-teal-600" />
      <path
        d="M20 12h10v8h8v10h-8v8H20v-8h-8V20h8z"
        className="fill-none stroke-ink-primary"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="25" r="4" className="fill-orange-500" />
    </g>
  );
}
