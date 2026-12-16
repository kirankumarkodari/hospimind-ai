import { useRequestExport } from '@hospimind/contracts';
import { Button, useToast } from '@hospimind/ui-web';
import { strings } from '../strings';
import { useCan } from '../useCan';

export interface ExportButtonProps {
  kind: 'board-pack' | 'mis';
  children: string;
}

/** Asks the server to prepare a file. Not drawn for someone who may not export. */
export function ExportButton({ kind, children }: ExportButtonProps) {
  const toast = useToast();
  const can = useCan();
  const { mutate, isPending } = useRequestExport({
    mutation: {
      onSuccess: (job) => toast(job.message),
      onError: () => toast(strings.actionFailed),
    },
  });
  if (!can('exports.request')) return null;
  return (
    <Button variant="primary" disabled={isPending} onClick={() => mutate({ kind })}>
      {children}
    </Button>
  );
}
