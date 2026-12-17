import { Redirect, useLocalSearchParams } from 'expo-router';
import { BranchBreakdownSheet, isBreakdownMetric } from '../../src/screens/sheets/BranchBreakdownSheet';

export default function BreakdownRoute() {
  const { metric } = useLocalSearchParams<{ metric: string }>();
  return isBreakdownMetric(metric) ? <BranchBreakdownSheet metric={metric} /> : <Redirect href="/" />;
}
