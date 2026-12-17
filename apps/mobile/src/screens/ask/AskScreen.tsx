import { colors } from '@hospimind/tokens';
import { Button, Chip, IconButton } from '@hospimind/ui-native';
import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import Sparkle from 'lucide-react-native/icons/sparkle';
import { useEffect, useRef, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { goBack } from '../../shell/goBack';
import { IllustrativeBadge } from '../../shell/IllustrativeBadge';
import { ScreenBackground } from '../../shell/ScreenBackground';
import { strings } from '../../strings';
import { AnswerCard } from './AnswerCard';
import { Composer } from './Composer';
import { useConversation, type Turn } from './useConversation';
import { useVoiceInput } from './useVoiceInput';

const text = strings.ask;
const PADDING = 16;

export interface AskScreenProps {
  /** True when the microphone on Home opened this screen. */
  startListening: boolean;
}

/** 02 Ask AI. A tab stays alive in the background, so the conversation is still there on return. */
export function AskScreen({ startListening }: AskScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const { turns, ask, isPending } = useConversation();
  const voice = useVoiceInput(ask);
  const { start } = voice;

  useEffect(() => {
    if (!startListening) return;
    // Used once, so coming back to this tab later does not turn the microphone on again.
    router.setParams({ voice: undefined });
    void start();
  }, [startListening, start]);

  /** Puts the newest question at the top, so its answer is read from the start. */
  const showNewest = ({ nativeEvent }: LayoutChangeEvent) =>
    list.current?.scrollTo({ y: nativeEvent.layout.y - PADDING, animated: true });

  const asked = new Set(turns.map(({ question }) => question));
  const latest = turns.filter(({ answer }) => answer).at(-1)?.answer;
  const suggestions = (latest?.followUps ?? text.starters).filter((question) => !asked.has(question));

  return (
    // Moves the text box up when the keyboard opens.
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg.base }}>
      <ScreenBackground />
      <AskHeader />
      <ScrollView
        ref={list}
        className="flex-1"
        contentContainerStyle={{ padding: PADDING, gap: 20 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {turns.length === 0 && (
          <View className="items-start gap-3">
            <Text className="mb-1 font-sans text-sm leading-5 text-ink-secondary">{text.intro}</Text>
            {text.starters.map((question) => (
              <Chip key={question} onPress={() => ask(question)}>
                {question}
              </Chip>
            ))}
          </View>
        )}
        {turns.map((turn, index) => (
          <View key={index} onLayout={index === turns.length - 1 ? showNewest : undefined}>
            <TurnView turn={turn} busy={isPending} onRetry={() => ask(turn.question, index)} />
          </View>
        ))}
      </ScrollView>
      <View style={{ paddingTop: 12, paddingBottom: bottom + 12 }}>
        <Composer
          suggestions={turns.length === 0 ? [] : suggestions}
          busy={isPending}
          onAsk={ask}
          voice={voice}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function AskHeader() {
  const { top } = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-center gap-3 border-b border-line-subtle px-4 pb-3"
      style={{ paddingTop: top + 12 }}
    >
      <IconButton label={strings.back} onPress={goBack}>
        <ChevronLeft size={22} color={colors.text.primary} />
      </IconButton>
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Sparkle size={16} color={colors.orange[400]} fill={colors.orange[400]} />
          <Text accessibilityRole="header" className="font-display text-lg text-ink-primary">
            {text.title}
          </Text>
        </View>
        <Text className="font-sans text-xs text-ink-secondary">{text.subtitle}</Text>
      </View>
      <IllustrativeBadge />
    </View>
  );
}

interface TurnViewProps {
  turn: Turn;
  /** True while any answer is on its way. */
  busy: boolean;
  onRetry: () => void;
}

function TurnView({ turn: { question, answer, failed }, busy, onRetry }: TurnViewProps) {
  return (
    <View className="gap-3">
      <View className="ml-11 self-end rounded-lg rounded-br-sm border border-teal-600 bg-teal-900 px-4 py-2.5">
        {/* The two sides of the chat only differ in looks, so a screen reader is told who speaks. */}
        <Text
          accessibilityLabel={`${text.you} ${question}`}
          className="font-sans text-sm leading-6 text-ink-primary"
        >
          {question}
        </Text>
      </View>
      {/* Read out when the answer arrives. */}
      <View accessibilityLiveRegion="polite">
        {answer && <AnswerCard answer={answer} />}
        {failed && (
          <View className="flex-row items-center gap-3">
            <Text accessibilityRole="alert" className="font-sans text-sm text-orange-300">
              {text.failed}
            </Text>
            <Button disabled={busy} onPress={onRetry}>
              {strings.tryAgain}
            </Button>
          </View>
        )}
        {!answer && !failed && <Text className="font-sans text-sm text-ink-secondary">{text.thinking}</Text>}
      </View>
    </View>
  );
}
