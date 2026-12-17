import type {
  Action,
  AnswerBlock,
  AskResponse,
  BarListBlock,
  BarListBlockItemsItem,
} from '@hospimind/contracts';
import { formatPercent } from '@hospimind/domain';
import { Button, Card, ProgressBar } from '@hospimind/ui-native';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { routeFor } from '../../routeFor';
import { strings } from '../../strings';

/** An answer is a list of blocks. The scripted answers and a real AI service send the same kinds. */
export function AnswerCard({ answer: { blocks, confidencePct } }: { answer: AskResponse }) {
  const content = blocks.filter(({ type }) => type !== 'actions');
  const actions = blocks.filter((block) => block.type === 'actions');
  return (
    <Card className="gap-3 rounded-tl-sm">
      {content.map((block, index) => (
        <Block key={index} block={block} />
      ))}
      {/* Above the buttons, as on every other AI card: first how sure, then what to do. */}
      {confidencePct !== undefined && (
        <Text className="font-sans text-xs text-ink-secondary">
          {strings.confidence(formatPercent(confidencePct))}
        </Text>
      )}
      {actions.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </Card>
  );
}

/** TypeScript knows which fields a block has from its `type`, and complains if a kind is left out. */
function Block({ block }: { block: AnswerBlock }) {
  switch (block.type) {
    case 'text':
      return (
        <Text className="font-sans text-sm leading-6 text-ink-primary">
          {block.segments.map(({ text, emphasis }, index) => (
            <Text key={index} className={EMPHASIS[emphasis ?? 'none']}>
              {text}
            </Text>
          ))}
        </Text>
      );
    case 'barList':
      return <BarList block={block} />;
    case 'note':
      return <Text className="font-sans text-xs leading-5 text-ink-secondary">{block.text}</Text>;
    case 'actions':
      return <Actions actions={block.actions} />;
  }
}

const EMPHASIS = { none: '', strong: 'font-semibold', highlight: 'font-semibold text-orange-300' } as const;

/** A longer name, such as a claim, goes above its bar. Beside it, the bar would have no room left. */
const LONGEST_NAME_BESIDE_BAR = 12;

function BarList({ block: { title, items } }: { block: BarListBlock }) {
  const namesAbove = items.some(({ label }) => label.length > LONGEST_NAME_BESIDE_BAR);
  return (
    <View>
      <Text className="font-medium text-xs uppercase tracking-wider text-ink-secondary">{title}</Text>
      <View className="mt-2.5 gap-2.5">
        {items.map(({ label, valuePct, tone }) => (
          <View key={label} accessible className={namesAbove ? 'gap-1' : 'flex-row items-center gap-3'}>
            <Text className={`font-sans text-xs text-ink-primary ${namesAbove ? '' : 'w-20'}`}>{label}</Text>
            <View className={`flex-row items-center gap-3 ${namesAbove ? '' : 'flex-1'}`}>
              <View className="flex-1">
                <ProgressBar pct={valuePct} tone={barTone(tone)} />
              </View>
              <Text
                className={`w-10 text-right font-semibold text-xs ${tone === 'warning' ? 'text-orange-300' : 'text-ink-primary'}`}
              >
                {formatPercent(valuePct)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Bars have three colours; the neutral tones use the normal one. */
function barTone(tone: BarListBlockItemsItem['tone']): 'good' | 'caution' | 'warning' {
  return tone === 'warning' || tone === 'caution' ? tone : 'good';
}

/** Only the buttons that lead somewhere: the phone has no Workforce or Referrals screen. */
function Actions({ actions }: { actions: Action[] }) {
  const links = actions.flatMap(({ id, label, kind, target, style }) => {
    // An answer may only open a screen. Anything that changes data is done there, by a person.
    const route = kind === 'navigate' ? routeFor(target) : undefined;
    return route ? [{ id, label, route, style }] : [];
  });
  if (links.length === 0) return null;
  return (
    <View className="flex-row flex-wrap gap-2">
      {links.map(({ id, label, route, style }) => (
        <Button
          key={id}
          variant={style === 'primary' ? 'urgent' : 'secondary'}
          onPress={() => router.push(route)}
        >
          {label}
        </Button>
      ))}
    </View>
  );
}
