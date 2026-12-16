import { useGetBriefing, type BriefingItem } from '@hospimind/contracts';
import { formatClipLength, formatTime, parseIso } from '@hospimind/domain';
import { Button, Card, useToast } from '@hospimind/ui-web';
import { Check, Sparkle } from 'lucide-react';
import { Link } from 'react-router';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

export function BriefingCard() {
  const toast = useToast();
  const query = useGetBriefing();
  if (!query.data) return <CardFallback query={query} className="min-h-88" />;

  const { generatedAt, headline, items, audio, sentOnWhatsApp } = query.data;
  return (
    <Card variant="ai">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium tracking-wider text-orange-300 uppercase">
          <Sparkle className="size-3.5 fill-current" aria-hidden="true" />
          {strings.briefing.eyebrow(formatTime(parseIso(generatedAt)))}
        </p>
        <div className="flex items-center gap-2 text-xs">
          {/* The audio clip does not exist yet. */}
          {audio && (
            <Button onClick={() => toast(strings.comingSoonDemo)}>
              {strings.briefing.listen(
                audio.languageLabel ?? audio.language,
                formatClipLength(audio.durationSeconds),
              )}
            </Button>
          )}
          {sentOnWhatsApp && (
            <p className="flex items-center gap-1.5 px-2 font-semibold">
              {strings.briefing.sentOnWhatsApp}
              <Check className="size-3.5 text-teal-300" aria-hidden="true" />
            </p>
          )}
        </div>
      </header>
      <h2 className="mt-3 font-display text-xl leading-snug font-semibold">
        {headline.map(({ text, emphasis }) => (
          <span key={text} className={emphasis === 'highlight' ? 'text-orange-300' : undefined}>
            {text}
          </span>
        ))}
      </h2>
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {items.map((item, index) => (
          <BriefingStep key={item.id} item={item} number={index + 1} />
        ))}
      </ol>
    </Card>
  );
}

function BriefingStep({ item, number }: { item: BriefingItem; number: number }) {
  const { title, detail, action } = item;
  return (
    <li className="rounded-lg bg-surface-inset p-3.5">
      <h3 className="text-xs font-medium text-orange-300 uppercase tabular-nums">
        {String(number).padStart(2, '0')} · {title}
      </h3>
      <p className="mt-1.5">{detail}</p>
      {action?.kind === 'navigate' && (
        <Link
          to={action.target}
          className="mt-2 inline-block text-xs font-semibold text-teal-300 hover:underline"
        >
          {action.label} <span aria-hidden="true">→</span>
        </Link>
      )}
    </li>
  );
}
