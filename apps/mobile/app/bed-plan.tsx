import { Redirect, useLocalSearchParams } from 'expo-router';
import { BedPlanSheet } from '../src/screens/sheets/BedPlanSheet';

export default function BedPlanRoute() {
  const { branch } = useLocalSearchParams<{ branch?: string }>();
  return branch ? <BedPlanSheet branch={branch} /> : <Redirect href="/" />;
}
