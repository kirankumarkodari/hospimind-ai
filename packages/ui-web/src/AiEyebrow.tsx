import { Sparkle } from 'lucide-react';

/** The small orange line above the title of an AI suggestion, e.g. "AI bed plan · suggested". */
export function AiEyebrow({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-orange-300 uppercase">
      <Sparkle className="size-3.5 fill-current" aria-hidden="true" />
      {children}
    </p>
  );
}
