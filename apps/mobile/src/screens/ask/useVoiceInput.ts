import { useToast } from '@hospimind/ui-native';
import { useFocusEffect } from 'expo-router';
import {
  ExpoSpeechRecognitionModule as speech,
  SpeechRecognizerErrorAndroid,
  useSpeechRecognitionEvent,
  type ExpoSpeechRecognitionErrorEvent,
} from 'expo-speech-recognition';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { strings } from '../../strings';

const text = strings.ask.voice;

export type VoiceLanguage = 'en' | 'te';

/** A phone listens for one language at a time, so it has to be told which. */
const LOCALES: Record<VoiceLanguage, string> = { en: 'en-IN', te: 'te-IN' };

export interface VoiceInput {
  listening: boolean;
  /** The words so far. They change while the user speaks. */
  heard: string;
  language: VoiceLanguage;
  /** Starts listening. While already listening, starts again in the given language. */
  start: (language?: VoiceLanguage) => Promise<void>;
  /** Stops listening and asks what was heard. */
  stop: () => void;
}

/**
 * Turns speech into a question. The phone does this itself, so the recording never leaves it.
 * `onQuestion` runs once, when the user stops speaking.
 */
export function useVoiceInput(onQuestion: (question: string) => void): VoiceInput {
  const toast = useToast();
  const [language, setLanguage] = useState<VoiceLanguage>('en');
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const onScreen = useRef(false);

  // The microphone is never left on after the user has moved to another screen.
  useFocusEffect(
    useCallback(() => {
      onScreen.current = true;
      return () => {
        onScreen.current = false;
        setListening(false);
        speech.abort();
      };
    }, []),
  );

  const start = useCallback(
    async (next: VoiceLanguage = language) => {
      if (!canListenOnDevice()) {
        toast(text.unavailable);
        return;
      }
      try {
        const { granted } = await speech.requestPermissionsAsync();
        if (!granted) {
          toast(text.notAllowed);
          return;
        }
        // The user may have left while the phone was asking for permission.
        if (!onScreen.current) return;
        setLanguage(next);
        setHeard('');
        setListening(true);
        speech.start({
          lang: LOCALES[next],
          interimResults: true,
          requiresOnDeviceRecognition: true,
          // Otherwise it may be heard as "I see you".
          contextualStrings: ['ICU'],
        });
      } catch {
        setListening(false);
        toast(text.failed);
      }
    },
    [language, toast],
  );

  useSpeechRecognitionEvent('result', ({ results, isFinal }) => {
    const words = results[0]?.transcript ?? '';
    if (!onScreen.current) return;
    setHeard(words);
    if (!isFinal) return;
    setListening(false);
    onQuestion(words);
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (event.error === 'aborted') return;
    setListening(false);
    if (needsLanguagePack(event)) {
      toast(text.downloading(text.languages[language]));
      speech
        .androidTriggerOfflineModelDownload({ locale: LOCALES[language] })
        .catch(() => toast(text.noLanguage(text.languages[language])));
      return;
    }
    toast(messageFor(event, text.languages[language]));
  });

  useSpeechRecognitionEvent('end', () => setListening(false));

  return { listening, heard, language, start, stop: () => speech.stop() };
}

/** Android 12 and older cannot promise to keep the recording on the phone. */
function canListenOnDevice(): boolean {
  if (Platform.OS === 'android' && Platform.Version < 33) return false;
  return speech.supportsOnDeviceRecognition();
}

/** Android knows this language, but has not downloaded it yet. */
function needsLanguagePack({ code }: ExpoSpeechRecognitionErrorEvent): boolean {
  return Platform.OS === 'android' && code === SpeechRecognizerErrorAndroid.ERROR_LANGUAGE_UNAVAILABLE;
}

function messageFor({ error }: ExpoSpeechRecognitionErrorEvent, language: string): string {
  switch (error) {
    case 'no-speech':
    case 'speech-timeout':
      return text.nothingHeard;
    // An iPhone says "not-allowed" when it would have to send the recording to Apple. It is not about
    // permission, which was given before listening started.
    case 'not-allowed':
    case 'language-not-supported':
      return text.noLanguage(language);
    default:
      return text.failed;
  }
}
