import { useAskAi, type AskResponse } from '@hospimind/contracts';
import { Badge, Button } from '@hospimind/ui-web';
import { SendHorizontal, Sparkle, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { isMock } from '../../apiMode';
import { strings } from '../../strings';
import { AnswerCard } from './AnswerCard';

/** One question. The answer is missing while it is on its way, or when it failed. */
interface Turn {
  question: string;
  answer?: AskResponse;
  failed?: boolean;
}

/** The limit in the API contract. */
const MAX_LENGTH = 500;

export interface AskPanelProps {
  open: boolean;
  onClose: () => void;
}

/**
 * The chat, on the right side of the window. It stays on the page while closed, so the conversation
 * is still there when it opens again, also on another screen. Reloading the page clears it.
 */
export function AskPanel({ open, onClose }: AskPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const newest = useRef<HTMLLIElement>(null);
  const titleId = useId();
  const [turns, setTurns] = useState<readonly Turn[]>([]);
  const [draft, setDraft] = useState('');
  // Asking changes no data, so the screens behind the panel need no refresh.
  const { mutate, isPending } = useAskAi({ mutation: { meta: { readOnly: true } } });

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    element.showModal();
    input.current?.focus();
    return () => element.close();
  }, [open]);

  // Puts the newest question at the top, so its answer is read from the start.
  useEffect(() => {
    if (log.current && newest.current) log.current.scrollTop = newest.current.offsetTop;
  }, [turns]);

  /** Asks a new question, or asks the one at `index` again. */
  const ask = (text: string, index = turns.length) => {
    const question = text.trim();
    if (!question || isPending) return;
    const save = (turn: Turn) =>
      setTurns((current) => [...current.slice(0, index), turn, ...current.slice(index + 1)]);
    save({ question });
    // The button that was clicked is about to disappear, so the focus goes back to the text box.
    input.current?.focus();
    mutate(
      { data: { question } },
      {
        onSuccess: (answer) => save({ question, answer }),
        onError: () => save({ question, failed: true }),
      },
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault(); // Otherwise the browser reloads the page.
    if (isPending || !draft.trim()) return;
    ask(draft);
    setDraft('');
  };

  const asked = new Set(turns.map(({ question }) => question));
  const latest = turns.filter(({ answer }) => answer).at(-1)?.answer;
  const suggestions = (latest?.followUps ?? strings.ask.starters).filter((item) => !asked.has(item));

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={onClose}
      // The content covers the whole dialog, so a click on the dialog itself is a click beside it.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-120 border-l border-line-strong bg-surface-base text-sm text-ink-primary backdrop:bg-surface-sidebar/75"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start gap-3 border-b border-line-subtle px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="flex items-center gap-2 font-display text-lg font-semibold">
              <Sparkle className="size-4 fill-current text-orange-400" aria-hidden="true" />
              {strings.ask.title}
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">{strings.ask.subtitle}</p>
          </div>
          {isMock && <Badge className="mt-1">{strings.illustrativeData}</Badge>}
          <button
            type="button"
            aria-label={strings.ask.close}
            onClick={onClose}
            className="grid size-8 cursor-pointer place-items-center rounded-md text-ink-secondary hover:bg-surface-cardHover hover:text-ink-primary"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {turns.length === 0 && <p className="px-5 pt-5 text-ink-secondary">{strings.ask.intro}</p>}
        {/* role="log" makes screen readers read new answers out as they arrive. */}
        <div
          ref={log}
          role="log"
          aria-label={strings.ask.conversation}
          className="relative min-h-0 flex-1 overflow-y-auto px-5 py-5"
        >
          <ol className="flex flex-col gap-6">
            {turns.map(({ question, answer, failed }, index) => (
              <li
                key={index}
                ref={index === turns.length - 1 ? newest : undefined}
                className="flex flex-col gap-3"
              >
                <p
                  lang={answer?.language}
                  className="ml-10 self-end rounded-lg rounded-br-sm border border-teal-600 bg-teal-900 px-4 py-2.5"
                >
                  <span className="sr-only">{strings.ask.you} </span>
                  {question}
                </p>
                {answer && <AnswerCard answer={answer} onNavigate={onClose} />}
                {failed && (
                  <div className="flex items-center gap-3">
                    <p className="text-orange-300">{strings.ask.failed}</p>
                    <Button disabled={isPending} onClick={() => ask(question, index)}>
                      {strings.tryAgain}
                    </Button>
                  </div>
                )}
                {!answer && !failed && (
                  <p className="animate-pulse text-ink-secondary motion-reduce:animate-none">
                    {strings.ask.thinking}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>

        <div className="border-t border-line-subtle px-5 py-4">
          {suggestions.length > 0 && (
            <ul aria-label={strings.ask.suggestions} className="mb-3 flex flex-wrap gap-2">
              {suggestions.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => ask(question)}
                    className="cursor-pointer rounded-pill border border-line-strong bg-surface-cardHover px-3.5 py-1.5 text-left text-xs hover:border-teal-400 disabled:cursor-default disabled:opacity-60"
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submit} className="flex gap-2">
            <input
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_LENGTH}
              aria-label={strings.ask.inputLabel}
              placeholder={strings.ask.placeholder}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-md border border-line-strong bg-surface-card px-4 py-2.5 placeholder:text-ink-secondary"
            />
            <Button
              type="submit"
              variant="urgent"
              aria-label={strings.ask.send}
              disabled={isPending || !draft.trim()}
            >
              <SendHorizontal className="size-4" aria-hidden="true" />
            </Button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
