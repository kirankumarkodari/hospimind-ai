import { colors } from '@hospimind/tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { RefreshControl, type RefreshControlProps } from 'react-native';

/** "Pull down to refresh": pass the result to a ScrollView as its `refreshControl`. */
export function useRefreshControl(): ReactElement<RefreshControlProps> {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      colors={[colors.teal[400]]}
      tintColor={colors.teal[400]}
      progressBackgroundColor={colors.bg.cardHover}
    />
  );
}
