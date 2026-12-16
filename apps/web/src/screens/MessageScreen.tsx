import { PageHeader } from '../shell/PageHeader';

/** A page with only a heading and one sentence: screens not built yet, and unknown addresses. */
export function MessageScreen({ title, body }: { title: string; body: string }) {
  return <PageHeader title={title} subtitle={body} />;
}
