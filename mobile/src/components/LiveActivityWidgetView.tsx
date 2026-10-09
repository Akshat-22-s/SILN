import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LiveActivityWidget } from '../types';

interface Props {
  widget: LiveActivityWidget;
}

export const LiveActivityWidgetView: React.FC<Props> = ({ widget }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.previewLabel}>LIVE ACTIVITY / LOCK SCREEN WIDGET</Text>

      {/* Dynamic Island Style Card */}
      <View style={styles.islandBox}>
        <View style={styles.topRow}>
          <View style={styles.eventInfoGroup}>
            <Text style={styles.eventTitle}>{widget.event_info.title}</Text>
            <Text style={styles.eventSub}>Target: {widget.event_info.target_arrival}</Text>
          </View>

          <View style={styles.countdownPill}>
            <View style={styles.redDot} />
            <Text style={styles.countdownText}>
              {widget.departure_monitor.minutes_until_departure <= 0
                ? 'LEAVE NOW'
                : `${widget.departure_monitor.minutes_until_departure}m left`}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.navRow}>
          <View style={styles.navIconBox}>
            <MaterialCommunityIcons name="navigation-variant" size={20} color="#00e5ff" />
          </View>
          <View style={styles.navTextGroup}>
            <Text style={styles.maneuverText}>{widget.vehicle_navigation.navigation_action.first_maneuver}</Text>
            <Text style={styles.routeText}>
              {widget.vehicle_navigation.recommended_route} • {widget.vehicle_navigation.estimated_drive_time_mins} min drive
            </Text>
          </View>
          {widget.vehicle_navigation.tolls_present && (
            <View style={styles.tollTag}><Text style={styles.tollTagText}>TOLL</Text></View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 10,
  },
  previewLabel: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
    textAlign: 'center',
  },
  islandBox: {
    backgroundColor: '#000000',
    borderRadius: 24,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#30363d',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eventInfoGroup: {
    flex: 1,
  },
  eventTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  eventSub: {
    color: '#8b949e',
    fontSize: 11,
    marginTop: 1,
  },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.2)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ff4444',
    gap: 6,
  },
  redDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ff4444',
  },
  countdownText: {
    color: '#ff4444',
    fontSize: 12,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#21262d',
    marginVertical: 10,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  navTextGroup: {
    flex: 1,
  },
  maneuverText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  routeText: {
    color: '#8b949e',
    fontSize: 11,
    marginTop: 1,
  },
  tollTag: {
    backgroundColor: '#ffb703',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginLeft: 6,
  },
  tollTagText: {
    color: '#000',
    fontSize: 9,
    fontWeight: '800',
  },
});
