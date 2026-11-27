import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { RouteInfo, TravelMode } from '../types';

interface Props {
  routes: RouteInfo[];
  selectedRoute: RouteInfo | null;
  onSelectRoute: (route: RouteInfo) => void;
  mode: TravelMode;
}

export const RouteSelectorCard: React.FC<Props> = ({
  routes,
  selectedRoute,
  onSelectRoute,
  mode,
}) => {
  if (!routes || routes.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <Ionicons name="git-branch" size={16} color="#00e5ff" />
          <Text style={styles.headerTitle}>Route Options & Comparison</Text>
        </View>
        <Text style={styles.badgeCount}>{routes.length} Available</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollList}>
        {routes.map((route, idx) => {
          const isSelected = selectedRoute?.summary === route.summary || (!selectedRoute && idx === 0);
          
          let tagText = 'FASTEST';
          let tagColor = '#00e5ff';
          let tagBg = 'rgba(0, 229, 255, 0.15)';

          if (mode === 'driving') {
            if (!route.tollsPresent && idx > 0) {
              tagText = 'TOLL-FREE';
              tagColor = '#00e676';
              tagBg = 'rgba(0, 230, 118, 0.15)';
            } else if (idx === 2) {
              tagText = 'ECO FLOW';
              tagColor = '#ffb703';
              tagBg = 'rgba(255, 183, 3, 0.15)';
            }
          } else if (mode === 'metro') {
            if (idx === 0) {
              tagText = 'DIRECT LINE';
              tagColor = '#00e5ff';
            } else if (idx === 1) {
              tagText = 'INTERCHANGE';
              tagColor = '#ffb703';
              tagBg = 'rgba(255, 183, 3, 0.15)';
            } else {
              tagText = 'EXPRESS';
              tagColor = '#00e676';
              tagBg = 'rgba(0, 230, 118, 0.15)';
            }
          }

          return (
            <TouchableOpacity
              key={`${route.summary}_${idx}`}
              style={[
                styles.routeCard,
                isSelected && styles.routeCardSelected,
              ]}
              onPress={() => onSelectRoute(route)}
              activeOpacity={0.85}
            >
              {/* Top Tag & Checkmark */}
              <View style={styles.cardTopRow}>
                <View style={[styles.routeTag, { backgroundColor: tagBg }]}>
                  <Text style={[styles.routeTagText, { color: tagColor }]}>{tagText}</Text>
                </View>
                {isSelected ? (
                  <View style={styles.selectedCheck}>
                    <Ionicons name="checkmark-circle" size={18} color="#00e5ff" />
                  </View>
                ) : (
                  <View style={styles.unselectedRadio} />
                )}
              </View>

              {/* Route Summary */}
              <Text style={styles.routeSummary} numberOfLines={2}>
                {route.summary}
              </Text>

              {/* Primary Stats */}
              <View style={styles.timeDistanceRow}>
                <Text style={[styles.totalTimeText, isSelected && styles.totalTimeSelected]}>
                  {route.totalDurationMins} min
                </Text>
                <Text style={styles.distanceText}>
                  {(route.distanceMeters / 1000).toFixed(1)} km
                </Text>
              </View>

              {/* Dynamic Badges Row */}
              <View style={styles.badgesRow}>
                {route.trafficDelayMins > 0 ? (
                  <View style={styles.trafficDelayBadge}>
                    <Ionicons name="flame" size={11} color="#ff4444" />
                    <Text style={styles.trafficDelayText}>+{route.trafficDelayMins}m delay</Text>
                  </View>
                ) : (
                  <View style={styles.smoothFlowBadge}>
                    <Ionicons name="flash-outline" size={11} color="#00e676" />
                    <Text style={styles.smoothFlowText}>Smooth flow</Text>
                  </View>
                )}

                {mode === 'driving' && (
                  route.tollsPresent ? (
                    <View style={styles.tollBadge}>
                      <Text style={styles.tollBadgeText}>₹{route.tollCost || 85} Toll</Text>
                    </View>
                  ) : (
                    <View style={styles.tollFreeBadge}>
                      <Text style={styles.tollFreeBadgeText}>Free</Text>
                    </View>
                  )
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    backgroundColor: '#0d1117',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#21262d',
    padding: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    color: '#f0f6fc',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  badgeCount: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '600',
    backgroundColor: '#161b22',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  scrollList: {
    gap: 10,
    paddingRight: 10,
  },
  routeCard: {
    width: 200,
    backgroundColor: '#161b22',
    borderWidth: 1.5,
    borderColor: '#30363d',
    borderRadius: 12,
    padding: 12,
  },
  routeCardSelected: {
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
    shadowColor: '#00e5ff',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  routeTag: {
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 6,
  },
  routeTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  selectedCheck: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  unselectedRadio: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#484f58',
  },
  routeSummary: {
    color: '#e6edf3',
    fontSize: 12,
    fontWeight: '600',
    height: 32,
    lineHeight: 16,
    marginBottom: 8,
  },
  timeDistanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalTimeText: {
    color: '#f0f6fc',
    fontSize: 18,
    fontWeight: '800',
  },
  totalTimeSelected: {
    color: '#00e5ff',
  },
  distanceText: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '500',
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  trafficDelayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 68, 68, 0.12)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  trafficDelayText: {
    color: '#ff7b72',
    fontSize: 10,
    fontWeight: '600',
  },
  smoothFlowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0, 230, 118, 0.12)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  smoothFlowText: {
    color: '#00e676',
    fontSize: 10,
    fontWeight: '600',
  },
  tollBadge: {
    backgroundColor: 'rgba(255, 183, 3, 0.12)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  tollBadgeText: {
    color: '#ffb703',
    fontSize: 10,
    fontWeight: '700',
  },
  tollFreeBadge: {
    backgroundColor: 'rgba(0, 230, 118, 0.12)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  tollFreeBadgeText: {
    color: '#00e676',
    fontSize: 10,
    fontWeight: '700',
  },
});
