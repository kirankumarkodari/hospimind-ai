import { useGetBranches, useGetBriefing } from '@hospimind/contracts';
import { formatDateTime } from '@hospimind/domain';
import { colors } from '@hospimind/tokens';
import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNow } from '../../clock';
import { TAB_BAR_SPACE } from '../../shell/tabBar';
import { strings } from '../../strings';
import { AskBar } from './AskBar';
import { BriefingCard } from './BriefingCard';
import { HomeHeader } from './HomeHeader';
import { HomeTiles } from './HomeTiles';

/** 01 Owner home. */
export function HomeScreen() {
  const { top, bottom } = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };

  return (
    <View className="flex-1 bg-surface-base">
      <LinearGradient
        colors={[colors.teal[900], colors.bg.base, colors.bg.base, colors.bg.raised]}
        locations={[0, 0.35, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={{
          paddingTop: top + 12,
          paddingBottom: bottom + TAB_BAR_SPACE,
          paddingHorizontal: 16,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            colors={[colors.teal[400]]}
            tintColor={colors.teal[400]}
            progressBackgroundColor={colors.bg.cardHover}
          />
        }
      >
        <HomeHeader />
        <Greeting />
        <View className="mt-4 gap-3">
          <BriefingCard />
          <HomeTiles />
          <AskBar />
        </View>
      </ScrollView>
    </View>
  );
}

/** A part of its own, so the clock redraws only these two lines every minute. */
function Greeting() {
  const now = useNow();
  const { data: briefing } = useGetBriefing();
  const { data: branches } = useGetBranches();
  return (
    // Keeps its height while loading, so the cards below do not jump.
    <View className="mt-4 min-h-14 px-1">
      <Text accessibilityRole="header" className="font-display text-xl text-ink-primary">
        {briefing?.greeting}
      </Text>
      {branches && (
        <Text className="mt-1 font-sans text-sm text-ink-secondary">
          {strings.home.live(branches.length, formatDateTime(now))}
        </Text>
      )}
    </View>
  );
}
