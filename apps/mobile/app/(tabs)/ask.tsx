import { useLocalSearchParams } from 'expo-router';
import { AskScreen } from '../../src/screens/ask/AskScreen';

export default function AskRoute() {
  const { voice } = useLocalSearchParams<{ voice?: string }>();
  return <AskScreen startListening={voice !== undefined} />;
}
