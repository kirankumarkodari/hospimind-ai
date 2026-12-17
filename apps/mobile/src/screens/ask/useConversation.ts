import { useAskAi, type AskResponse } from '@hospimind/contracts';
import { useState } from 'react';

/** One question. The answer is missing while it is on its way, or when it failed. */
export interface Turn {
  question: string;
  answer?: AskResponse;
  failed?: boolean;
}

/** The questions and answers so far, oldest first. Closing the app clears them. */
export function useConversation() {
  const [turns, setTurns] = useState<readonly Turn[]>([]);
  // Asking changes no data, so the other screens need no refresh.
  const { mutate, isPending } = useAskAi({ mutation: { meta: { readOnly: true } } });

  /** Asks a new question, or asks the one at `index` again. */
  const ask = (text: string, index = turns.length) => {
    const question = text.trim();
    if (!question || isPending) return;
    const save = (turn: Turn) =>
      setTurns((current) => [...current.slice(0, index), turn, ...current.slice(index + 1)]);
    save({ question });
    mutate(
      { data: { question } },
      {
        onSuccess: (answer) => save({ question, answer }),
        onError: () => save({ question, failed: true }),
      },
    );
  };

  return { turns, ask, isPending };
}
