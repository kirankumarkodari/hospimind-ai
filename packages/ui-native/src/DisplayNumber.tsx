import { Text } from 'react-native';

/**
 * A number in the display font, Sora. Sora has no ₹ sign. A browser borrows a missing sign from the
 * next font in the list by itself, but a phone uses its own thin one, so here ₹ is drawn in Inter.
 */
export function DisplayNumber({ children, className = '' }: { children: string; className?: string }) {
  const [before, after] = children.split('₹');
  return (
    <Text className={`font-display ${className}`}>
      {before}
      {after !== undefined && (
        <>
          <Text className="font-semibold">₹</Text>
          {after}
        </>
      )}
    </Text>
  );
}
