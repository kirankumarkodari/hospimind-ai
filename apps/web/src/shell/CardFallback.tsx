import { Button, Card } from '@hospimind/ui-web';
import { strings } from '../strings';

export interface CardFallbackProps {
  /** The result of any generated query hook. */
  query: { isPending: boolean; isFetching: boolean; refetch: () => unknown };
  className?: string;
}

/** Stands in for a card that has no data yet: a grey box while loading, or an error with a retry. */
export function CardFallback({ query, className = '' }: CardFallbackProps) {
  if (query.isPending) {
    return (
      <Card
        role="status"
        aria-label={strings.loading}
        className={`animate-pulse motion-reduce:animate-none ${className}`}
      />
    );
  }
  return (
    <Card role="alert" className={className}>
      <p className="mb-3">{strings.loadFailed}</p>
      <Button onClick={() => void query.refetch()} disabled={query.isFetching}>
        {strings.tryAgain}
      </Button>
    </Card>
  );
}
