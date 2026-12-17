/** The Ask AI tab, opened in the real app. The microphone is the only part that is not real. */
import { configureApi } from '@hospimind/contracts';
import type * as Domain from '@hospimind/domain';
import { createMockFetch, createWorld, type World } from '@hospimind/mock';
import { act, configure, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { ExpoSpeechRecognitionModule as speech } from 'expo-speech-recognition';
import { Platform } from 'react-native';
import { queryClient } from './queryClient';

jest.mock('./apiMode', () => ({ isMock: true, connectApi: () => Promise.resolve() }));
jest.mock('./clock', () => ({
  useNow: () => jest.requireActual<typeof Domain>('@hospimind/domain').fixedClock().now(),
}));

type Listener = (event: unknown) => void;
/** What the app listens to on the microphone, by event name. */
const mockListeners = new Map<string, Listener>();

jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    supportsOnDeviceRecognition: jest.fn(),
    androidTriggerOfflineModelDownload: jest.fn(),
  },
  SpeechRecognizerErrorAndroid: { ERROR_LANGUAGE_UNAVAILABLE: 13 },
  useSpeechRecognitionEvent: (name: string, listener: Listener) => mockListeners.set(name, listener),
}));

const microphone = jest.mocked(speech);

// A failed call is tried once more after a second, so an error takes longer than the usual limit.
configure({ asyncUtilTimeout: 5000 });

const ICU = 'Which branch will run out of ICU beds first this week?';
const TELUGU = 'ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా?';

/** 33 is Android 13. */
const setAndroidVersion = (version: number) =>
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version);

beforeEach(() => {
  queryClient.clear();
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  setAndroidVersion(35);
  microphone.requestPermissionsAsync.mockResolvedValue({ granted: true } as never);
  microphone.supportsOnDeviceRecognition.mockReturnValue(true);
  microphone.androidTriggerOfflineModelDownload.mockResolvedValue({} as never);
});

async function openApp(url = '/ask', fetchImpl: typeof fetch = createMockFetch(createWorld())) {
  configureApi({ baseUrl: 'http://mock.test/api/v1', fetchImpl });
  return renderRouter('./app', { initialUrl: url });
}

const button = (name: RegExp | string) => screen.findByRole('button', { name });
const press = async (name: RegExp | string) => fireEvent.press(await button(name));
const type = async (question: string) => {
  await fireEvent.changeText(await screen.findByLabelText('Your question'), question);
  await press('Send');
};
/** Acts as the phone: says what the microphone did. */
const phoneSays = (name: string, event?: object) => act(() => mockListeners.get(name)?.(event));
const hear = (transcript: string, isFinal: boolean) =>
  phoneSays('result', { isFinal, results: [{ transcript, confidence: 1, segments: [] }] });

describe('Ask AI', () => {
  it('answers a suggested question with bars, a reason and a score', async () => {
    await openApp();
    await press(ICU);
    expect(
      await screen.findByText('Nizampet, around Wed 2 PM. Kadapa follows on Thursday.'),
    ).toBeOnTheScreen();
    expect(screen.getByText(/^Why: 2 ER admissions expected/)).toHaveTextContent(
      'Kondapur will still have 4 ICU beds free.',
      { exact: false },
    );
    for (const [name, pct] of [
      ['Nizampet', '100%'],
      ['Kadapa', '96%'],
      ['Kukatpally', '92%'],
      ['Proddutur', '75%'],
      ['Kondapur', '60%'],
    ] as const) {
      expect(screen.getByText(pct).parent?.parent).toHaveTextContent(`${name}${pct}`);
    }
    expect(screen.getByText('Confidence 91%')).toBeOnTheScreen();
    expect(screen.getByText('Illustrative data')).toBeOnTheScreen();
    // It has been asked, so it is not suggested again.
    expect(screen.queryByRole('button', { name: ICU })).toBeNull();
    expect(await button('Who is absent today?')).toBeOnTheScreen();
  });

  it('opens the transfer plan from an answer, and keeps the conversation', async () => {
    await openApp();
    await press(ICU);
    await press('Plan transfer to Kondapur');
    expect(screen).toHavePathnameWithParams('/bed-plan?branch=nizampet');
    await press('Accept plan');
    expect(screen).toHavePathname('/ask');
    expect(await screen.findByText(/^Nizampet, around Wed 2 PM/)).toBeOnTheScreen();
  });

  it('shows the ICU patients behind an answer', async () => {
    await openApp();
    await press(ICU);
    await press('Show patients');
    expect(screen).toHavePathnameWithParams('/icu?branch=nizampet');
    expect(await screen.findByText('Nizampet · 11 of 12 occupied')).toBeOnTheScreen();
    expect(screen.getAllByText(/^IC-\d\d$/)).toHaveLength(12);
  });

  it('answers typed questions, also in Telugu, one after the other', async () => {
    await openApp();
    await type(`  ${TELUGU} `);
    expect(await screen.findByText(/Likely between ₹18.8 Cr and ₹20.4 Cr/)).toBeOnTheScreen();
    expect(screen.getByLabelText(`You asked: ${TELUGU}`)).toBeOnTheScreen();
    expect(screen.getByLabelText('Your question')).toHaveDisplayValue('');
    await type('What is the weather?');
    expect(await screen.findByText(/^I can answer questions about beds/)).toBeOnTheScreen();
    expect(screen.getAllByLabelText(/^You asked:/)).toHaveLength(2);
  });

  it('leaves out a button when the phone has no screen for it', async () => {
    await openApp();
    await press('Who is absent today?');
    expect(await screen.findByText(/rostered staff are not in today/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Open workforce' })).toBeNull();
  });

  it('opens the claims from the claims answer', async () => {
    await openApp();
    await press('Top 5 unpaid claims');
    await press('Open claims');
    expect(await screen.findByText('11 claims · ₹38 L')).toBeOnTheScreen();
  });

  it('offers a retry when an answer fails, in the same place', async () => {
    const working = createMockFetch(createWorld());
    let online = false;
    await openApp('/ask', (input, init) =>
      String(input).endsWith('/ai/ask') && !online
        ? Promise.reject(new TypeError('offline'))
        : working(input, init),
    );
    await type('Top 5 unpaid claims');
    expect(await screen.findByText('Could not get an answer.')).toBeOnTheScreen();
    online = true;
    await press('Try again');
    expect(await screen.findByText(/^The top 5 unpaid claims add up to/)).toBeOnTheScreen();
    expect(screen.queryByText('Could not get an answer.')).toBeNull();
    expect(screen.getAllByLabelText(/^You asked:/)).toHaveLength(1);
  });

  it('goes back to Home', async () => {
    await openApp('/');
    await press('Ask Hospimind anything…');
    expect(screen).toHavePathname('/ask');
    expect(microphone.start).not.toHaveBeenCalled();
    await press('Back');
    expect(screen).toHavePathname('/');
  });

  it('is not offered to someone who may not ask', async () => {
    const world: World = createWorld();
    world.me.permissions = ['dashboard.view'];
    await openApp('/', createMockFetch(world));
    expect(await screen.findByText('Good morning, Mohan garu')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Ask Hospimind/ })).toBeNull());
    expect(screen.queryByText('Ask AI')).toBeNull();
  });
});

describe('Asking by voice', () => {
  const listen = async () => {
    await openApp();
    await press('Ask by voice');
    expect(await screen.findByText('Listening in English…')).toBeOnTheScreen();
  };

  it('shows the words while they are spoken, then asks them', async () => {
    await listen();
    expect(microphone.start).toHaveBeenCalledWith(
      expect.objectContaining({ lang: 'en-IN', requiresOnDeviceRecognition: true }),
    );
    await hear('who is', false);
    expect(screen.getByText('who is')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^You asked:/)).toBeNull();
    await hear('who is absent today', true);
    await phoneSays('end');
    expect(await screen.findByText(/rostered staff are not in today/)).toBeOnTheScreen();
    expect(screen.getAllByLabelText(/^You asked:/)).toHaveLength(1);
  });

  it('switches to Telugu, and remembers it for the next question', async () => {
    await listen();
    await press('Telugu');
    expect(await screen.findByText('Listening in Telugu…')).toBeOnTheScreen();
    await hear(TELUGU, true);
    expect(await screen.findByText(/^December likely ends at/)).toBeOnTheScreen();
    await press('Ask by voice');
    expect(microphone.start).toHaveBeenLastCalledWith(expect.objectContaining({ lang: 'te-IN' }));
  });

  it('starts by itself when opened from the microphone on Home', async () => {
    await openApp('/');
    await press('Ask by voice');
    expect(await screen.findByText('Listening in English…')).toBeOnTheScreen();
    expect(microphone.start).toHaveBeenCalledTimes(1);
  });

  it('turns the microphone off when the user leaves', async () => {
    await openApp('/');
    await press('Ask by voice');
    expect(await screen.findByText('Listening in English…')).toBeOnTheScreen();
    microphone.abort.mockClear();
    await press('Back');
    expect(microphone.abort).toHaveBeenCalled();
    await press('Ask Hospimind anything…');
    expect(await screen.findByLabelText('Your question')).toBeOnTheScreen();
    expect(microphone.start).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ error: 'no-speech', code: 7 }, 'Did not hear a question. Please try again.'],
    [{ error: 'language-not-supported', code: 12 }, /^This phone cannot listen in English by itself/],
    [{ error: 'audio-capture', code: 3 }, /^Voice input did not work/],
  ])('says what went wrong: %j', async (event, message) => {
    await listen();
    await phoneSays('error', event);
    await phoneSays('end');
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.getByLabelText('Your question')).toBeOnTheScreen();
    expect(microphone.androidTriggerOfflineModelDownload).not.toHaveBeenCalled();
  });

  it('has the phone download a language it does not have yet', async () => {
    await listen();
    await phoneSays('error', { error: 'language-not-supported', code: 13 });
    expect(microphone.androidTriggerOfflineModelDownload).toHaveBeenCalledWith({ locale: 'en-IN' });
    expect(await screen.findByText(/needs its English voice pack/)).toBeOnTheScreen();
  });

  it('does not listen without permission', async () => {
    microphone.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);
    await openApp();
    await press('Ask by voice');
    expect(await screen.findByText(/^Please allow the microphone/)).toBeOnTheScreen();
    expect(microphone.start).not.toHaveBeenCalled();
  });

  it('does not listen on a phone that would send the recording away', async () => {
    setAndroidVersion(31);
    await openApp();
    await press('Ask by voice');
    expect(await screen.findByText(/^This phone cannot turn speech into text by itself/)).toBeOnTheScreen();
    expect(microphone.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(microphone.start).not.toHaveBeenCalled();
  });
});
