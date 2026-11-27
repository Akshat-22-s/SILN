import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CalendarEvent, RouteInfo, TravelMode } from '../types';
import { RouteSelectorCard } from '../components/RouteSelectorCard';

interface Props {
  events: CalendarEvent[];
  selectedEvent: CalendarEvent | null;
  onSelectEvent: (event: CalendarEvent, mode: TravelMode) => void;
  activeMode: TravelMode;
  onModeChange: (mode: TravelMode) => void;
  onOpenPlanner?: () => void;
  routes?: RouteInfo[];
  selectedRoute?: RouteInfo | null;
  onSelectRoute?: (route: RouteInfo) => void;
}

export const UpcomingTripsScreen: React.FC<Props> = ({
  events,
  selectedEvent,
  onSelectEvent,
  activeMode,
  onModeChange,
  onOpenPlanner,
  routes,
  selectedRoute,
  onSelectRoute,
}) => {
  const [synced] = useState(true);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.headerTitle}>Upcoming Trips</Text>
          <Text style={styles.headerSub}>Synchronized with Google Calendar</Text>
        </View>
        <View style={styles.syncBadge}>
          <Ionicons name="calendar" size={16} color="#00e5ff" />
          <Text style={styles.syncText}>{synced ? 'Synced' : 'Offline'}</Text>
        </View>
      </View>

      {/* Plan New Trip Banner / Button */}
      {onOpenPlanner && (
        <TouchableOpacity
          style={styles.planNewTripButton}
          onPress={onOpenPlanner}
          activeOpacity={0.85}
        >
          <View style={styles.planBtnIconBox}>
            <Ionicons name="add" size={20} color="#0c0f14" />
          </View>
          <View style={styles.planBtnTextBox}>
            <Text style={styles.planBtnTitle}>Plan & Save New Trip</Text>
            <Text style={styles.planBtnSub}>Set custom arrival, parking buffer & mode</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#00e5ff" />
        </TouchableOpacity>
      )}

      {/* Banner */}
      <View style={styles.summaryBanner}>
        <Text style={styles.summaryBannerText}>
          {events.length} Trips Available • Smart Buffer Engine Active
        </Text>
      </View>

      {/* Mode Selector Tabs */}
      <View style={styles.modeTabs}>
        <TouchableOpacity
          style={[styles.modeTab, activeMode === 'driving' && styles.modeTabActive]}
          onPress={() => onModeChange('driving')}
        >
          <Ionicons
            name="car"
            size={16}
            color={activeMode === 'driving' ? '#0c0f14' : '#8b949e'}
          />
          <Text style={[styles.modeTabText, activeMode === 'driving' && styles.modeTabTextActive]}>
            Driving
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeTab, activeMode === 'metro' && styles.modeTabActive]}
          onPress={() => onModeChange('metro')}
        >
          <MaterialCommunityIcons
            name="subway"
            size={16}
            color={activeMode === 'metro' ? '#0c0f14' : '#8b949e'}
          />
          <Text style={[styles.modeTabText, activeMode === 'metro' && styles.modeTabTextActive]}>
            Metro
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeTab, activeMode === 'walking' && styles.modeTabActive]}
          onPress={() => onModeChange('walking')}
        >
          <Ionicons
            name="walk"
            size={16}
            color={activeMode === 'walking' ? '#0c0f14' : '#8b949e'}
          />
          <Text style={[styles.modeTabText, activeMode === 'walking' && styles.modeTabTextActive]}>
            Walking
          </Text>
        </TouchableOpacity>
      </View>

      {/* Dynamic Multi-Route Selector Card */}
      {routes && routes.length > 0 && onSelectRoute && (
        <View style={styles.routeSelectorWrapper}>
          <RouteSelectorCard
            routes={routes}
            selectedRoute={selectedRoute || routes[0]}
            onSelectRoute={onSelectRoute}
            mode={activeMode}
          />
        </View>
      )}

      {/* Trip Cards */}
      {events.map((ev, index) => {
        const isSelected = selectedEvent?.id === ev.id;
        const isImmediate = index === 0;

        return (
          <TouchableOpacity
            key={ev.id}
            style={[styles.tripCard, isSelected && styles.tripCardSelected]}
            onPress={() => onSelectEvent(ev, activeMode)}
            activeOpacity={0.8}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.eventTime}>
                {new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  isImmediate ? styles.statusBadgeUrgent : styles.statusBadgeNormal,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    isImmediate ? styles.statusTextUrgent : styles.statusTextNormal,
                  ]}
                >
                  {isImmediate ? 'LEAVE SOON (7m left)' : 'PLENTY OF TIME'}
                </Text>
              </View>
            </View>

            <Text style={styles.tripTitle}>{ev.title}</Text>

            <View style={styles.venueRow}>
              <Ionicons name="location-outline" size={14} color="#8b949e" />
              <Text style={styles.venueText} numberOfLines={1}>
                {ev.location || 'Physical Destination'}
              </Text>
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.targetArrivalPill}>
                <Ionicons name="time-outline" size={13} color="#00e5ff" />
                <Text style={styles.targetArrivalPillText}>Arrive 5m early</Text>
              </View>

              {activeMode === 'driving' && (
                <View style={styles.parkingPill}>
                  <Text style={styles.parkingPillText}>+5m Parking</Text>
                </View>
              )}

              <View style={styles.tapToViewPill}>
                <Text style={styles.tapToViewText}>Tap to Plan ➔</Text>
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0f14',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
  },
  headerSub: {
    color: '#8b949e',
    fontSize: 12,
    marginTop: 2,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    gap: 6,
  },
  syncText: {
    color: '#00e5ff',
    fontSize: 11,
    fontWeight: '700',
  },
  planNewTripButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161e2b',
    borderWidth: 1.5,
    borderColor: '#00e5ff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    gap: 12,
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  planBtnIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#00e5ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBtnTextBox: {
    flex: 1,
  },
  planBtnTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  planBtnSub: {
    color: '#8b949e',
    fontSize: 11,
    marginTop: 2,
  },
  routeSelectorWrapper: {
    marginBottom: 16,
  },
  summaryBanner: {
    backgroundColor: 'rgba(255, 140, 0, 0.12)',
    borderWidth: 1,
    borderColor: '#ff8c00',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 14,
    alignItems: 'center',
  },
  summaryBannerText: {
    color: '#ffa500',
    fontSize: 13,
    fontWeight: '700',
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#161b22',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  modeTabActive: {
    backgroundColor: '#00e5ff',
  },
  modeTabText: {
    color: '#8b949e',
    fontSize: 12,
    fontWeight: '700',
  },
  modeTabTextActive: {
    color: '#0c0f14',
  },
  tripCard: {
    backgroundColor: '#161b22',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#21262d',
  },
  tripCardSelected: {
    borderColor: '#00e5ff',
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventTime: {
    color: '#8b949e',
    fontSize: 13,
    fontWeight: '700',
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  statusBadgeUrgent: {
    backgroundColor: 'rgba(255, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#ff4444',
  },
  statusBadgeNormal: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusTextUrgent: {
    color: '#ff4444',
  },
  statusTextNormal: {
    color: '#00e5ff',
  },
  tripTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  venueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  venueText: {
    color: '#c9d1d9',
    fontSize: 13,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#21262d',
    paddingTop: 10,
  },
  targetArrivalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0d1117',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  targetArrivalPillText: {
    color: '#00e5ff',
    fontSize: 11,
    fontWeight: '600',
  },
  parkingPill: {
    backgroundColor: '#0d1117',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  parkingPillText: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '600',
  },
  tapToViewPill: {
    marginLeft: 'auto',
  },
  tapToViewText: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '700',
  },
});
