import { useGetBriefing, type BriefingItem } from '@hospimind/contracts';
import { formatClipLength } from '@hospimind/domain';
import { colors } from '@hospimind/tokens';
import { AiEyebrow, Card, useToast } from '@hospimind/ui-native';
import { router } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Play from 'lucide-react-native/icons/play';
import { Pressable, Text, View } from 'react-native';
import { routeFor } from '../../routeFor';
import { CardFallback } from '../../shell/CardFallback';
import { strings } from '../../strings';

export function BriefingCard() {
  const toast = useToast();
  const query = useGetBriefing();
  if (!query.data) return <CardFallback query={query} className="min-h-52" />;

  const { headlineShort, items, audio } = query.data;
  const language = audio?.languageLabel ?? audio?.language ?? '';
  return (
    <Card variant="ai">
      <View className="flex-row items-center justify-between gap-2">
        <AiEyebrow>{strings.briefing.eyebrow}</AiEyebrow>
        {/* The audio clip does not exist yet. */}
        {audio && (
          <Pressable
            onPress={() => toast(strings.comingSoonDemo)}
            accessibilityRole="button"
            accessibilityLabel={strings.briefing.listen(language)}
            hitSlop={8}
            className="flex-row items-center gap-1.5 rounded-pill border border-line-strong bg-surface-cardHover px-3 py-1.5 active:opacity-70"
          >
            <Play size={10} color={colors.text.primary} fill={colors.text.primary} />
            <Text className="font-medium text-xs text-ink-primary">
              {strings.briefing.audio(language, formatClipLength(audio.durationSeconds))}
            </Text>
          </Pressable>
        )}
      </View>
      <Text className="mt-3 font-display text-md leading-6 text-ink-primary">
        {headlineShort.map(({ text, emphasis }) => (
          <Text key={text} className={emphasis === 'highlight' ? 'text-orange-300' : ''}>
            {text}
          </Text>
        ))}
      </Text>
      <View className="mt-1">
        {items.map((item) => (
          <BriefingLine key={item.id} item={item} />
        ))}
      </View>
    </Card>
  );
}

/** One thing to do. It is a button only when the phone has a screen for it. */
function BriefingLine({ item }: { item: BriefingItem }) {
  const route = routeFor(item.action?.target);
  const text = <Text className="flex-1 font-sans text-sm text-ink-primary">• {item.summary}</Text>;
  if (!route) return <View className="min-h-9 flex-row items-center">{text}</View>;
  return (
    <Pressable
      onPress={() => router.push(route)}
      accessibilityRole="button"
      accessibilityLabel={item.summary}
      accessibilityHint={item.action?.label}
      className="min-h-9 flex-row items-center gap-2 active:opacity-70"
    >
      {text}
      <ChevronRight size={16} color={colors.text.secondary} />
    </Pressable>
  );
}
