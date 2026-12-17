import { colors } from '@hospimind/tokens';
import { Chip, IconButton } from '@hospimind/ui-native';
import Mic from 'lucide-react-native/icons/mic';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import Square from 'lucide-react-native/icons/square';
import { useState } from 'react';
import { Keyboard, ScrollView, Text, TextInput, View } from 'react-native';
import { strings } from '../../strings';
import type { VoiceInput, VoiceLanguage } from './useVoiceInput';

const text = strings.ask;
/** The limit in the API contract. */
const MAX_LENGTH = 500;
const LANGUAGES: readonly VoiceLanguage[] = ['en', 'te'];
const ICON = { size: 22, color: colors.text.inverse } as const;

export interface ComposerProps {
  /** Questions to pick from, above the text box. */
  suggestions: readonly string[];
  /** True while an answer is on its way. */
  busy: boolean;
  onAsk: (question: string) => void;
  voice: VoiceInput;
}

/** Where a question is typed or spoken. The round button sends when there is text, and listens when not. */
export function Composer({ suggestions, busy, onAsk, voice }: ComposerProps) {
  const [draft, setDraft] = useState('');
  const send = () => {
    if (busy || !draft.trim()) return;
    Keyboard.dismiss(); // Makes room for the answer.
    onAsk(draft);
    setDraft('');
  };

  if (voice.listening) return <Listening voice={voice} />;
  return (
    <View className="gap-3">
      {suggestions.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel={text.suggestions}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
        >
          {suggestions.map((question) => (
            <Chip key={question} disabled={busy} onPress={() => onAsk(question)}>
              {question}
            </Chip>
          ))}
        </ScrollView>
      )}
      <View className="flex-row items-center gap-2 px-4">
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={send}
          submitBehavior="submit"
          returnKeyType="send"
          maxLength={MAX_LENGTH}
          accessibilityLabel={text.inputLabel}
          placeholder={text.placeholder}
          placeholderTextColor={colors.text.secondary}
          selectionColor={colors.teal[400]}
          className="min-h-12 flex-1 rounded-pill border border-line-strong bg-surface-card px-5 font-sans text-md text-ink-primary"
        />
        {draft.trim() ? (
          <IconButton label={text.send} onPress={send} variant="urgent" size="lg" disabled={busy}>
            <SendHorizontal {...ICON} />
          </IconButton>
        ) : (
          <IconButton
            label={text.voice.start}
            onPress={() => void voice.start()}
            variant="urgent"
            size="lg"
            disabled={busy}
          >
            <Mic {...ICON} />
          </IconButton>
        )}
      </View>
    </View>
  );
}

/** Takes the place of the text box while the microphone is on. */
function Listening({ voice: { heard, language, start, stop } }: { voice: VoiceInput }) {
  return (
    <View className="gap-3 px-4">
      <View className="flex-row gap-2">
        {LANGUAGES.map((option) => (
          <Chip
            key={option}
            selected={option === language}
            onPress={() => {
              if (option !== language) void start(option);
            }}
          >
            {text.voice.languages[option]}
          </Chip>
        ))}
      </View>
      <View className="flex-row items-center gap-2">
        <View className="min-h-12 flex-1 justify-center rounded-lg border border-line-ai bg-surface-card px-5 py-3">
          <Text
            accessibilityLiveRegion="polite"
            className={`font-sans text-md ${heard ? 'text-ink-primary' : 'text-ink-secondary'}`}
          >
            {heard || text.voice.listening(text.voice.languages[language])}
          </Text>
        </View>
        <IconButton label={text.voice.stop} onPress={stop} variant="urgent" size="lg">
          <Square {...ICON} size={18} fill={ICON.color} />
        </IconButton>
      </View>
    </View>
  );
}
