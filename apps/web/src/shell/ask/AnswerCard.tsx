import type {
  Action,
  AnswerBlock,
  AskResponse,
  BarListBlock,
  BarListBlockItemsItem,
} from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { Button, ProgressBar } from '@hospimind/ui-web';
import { useNavigate } from 'react-router';
import { strings } from '../../strings';

export interface AnswerCardProps {
  answer: AskResponse;
  /** Called when a button opens another screen, so the panel can get out of the way. */
  onNavigate: () => void;
}

/** An answer is a list of blocks. The scripted answers and a real AI service send the same kinds. */
export function AnswerCard({ answer: { blocks, confidencePct }, onNavigate }: AnswerCardProps) {
  const content = blocks.filter(({ type }) => type !== 'actions');
  const actions = blocks.filter((block) => block.type === 'actions');
  return (
    <div className="flex flex-col gap-3 rounded-lg rounded-tl-sm border border-line-strong bg-linear-to-b from-surface-cardHover to-surface-raised p-4">
      {content.map((block, index) => (
        <Block key={index} block={block} onNavigate={onNavigate} />
      ))}
      {/* Above the buttons, as on every other AI card: first how sure, then what to do. */}
      {confidencePct !== undefined && (
        <p className="text-xs text-ink-secondary">{strings.confidence(formatPercent(confidencePct))}</p>
      )}
      {actions.map((block, index) => (
        <Block key={index} block={block} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

/** TypeScript knows which fields a block has from its `type`, and complains if a kind is left out. */
function Block({ block, onNavigate }: { block: AnswerBlock; onNavigate: () => void }) {
  switch (block.type) {
    case 'text':
      return (
        <p className="leading-relaxed">
          {block.segments.map(({ text, emphasis }, index) =>
            emphasis === 'strong' || emphasis === 'highlight' ? (
              <strong key={index} className={emphasis === 'highlight' ? 'text-orange-300' : 'font-semibold'}>
                {text}
              </strong>
            ) : (
              <span key={index}>{text}</span>
            ),
          )}
        </p>
      );
    case 'barList':
      return <BarList block={block} />;
    case 'note':
      return <p className="text-xs leading-relaxed text-ink-secondary">{block.text}</p>;
    case 'actions':
      return <Actions actions={block.actions} onNavigate={onNavigate} />;
  }
}

function BarList({ block: { title, items } }: { block: BarListBlock }) {
  return (
    <div>
      <h3 className="text-xs font-medium tracking-wider text-ink-secondary uppercase">{title}</h3>
      <ul className="mt-2.5 flex flex-col gap-2 text-xs">
        {items.map(({ label, valuePct, tone }) => (
          <li key={label} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-3">
            <span>{label}</span>
            <ProgressBar pct={valuePct} tone={barTone(tone)} />
            <span
              className={`text-right font-semibold tabular-nums ${tone === 'warning' ? 'text-orange-300' : ''}`}
            >
              {formatPercent(valuePct)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Bars have three colours; the neutral tones use the normal one. */
function barTone(tone: BarListBlockItemsItem['tone']): 'good' | 'caution' | 'warning' {
  return tone === 'warning' || tone === 'caution' ? tone : 'good';
}

function Actions({ actions, onNavigate }: { actions: Action[]; onNavigate: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map(
        ({ id, label, kind, target, style }) =>
          // An answer may only open a screen. Anything that changes data is done there, by a person.
          kind === 'navigate' && (
            <Button
              key={id}
              variant={style === 'primary' ? 'urgent' : 'secondary'}
              onClick={() => {
                void navigate(target);
                onNavigate();
              }}
            >
              {label}
            </Button>
          ),
      )}
    </div>
  );
}
