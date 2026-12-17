import { Redirect, useLocalSearchParams } from 'expo-router';
import { IcuSheet } from '../src/screens/sheets/IcuSheet';

export default function IcuRoute() {
  const { branch } = useLocalSearchParams<{ branch?: string }>();
  return branch ? <IcuSheet branch={branch} /> : <Redirect href="/" />;
}
