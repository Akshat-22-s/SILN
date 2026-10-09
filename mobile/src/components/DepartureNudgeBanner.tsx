import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DepartureStatus } from '../types';

interface Props {
  minutesUntilDeparture: number;
  eventTitle: string;
  targetArrivalTime: string;
  status: DepartureStatus;
  onPress?: () => void;
}

export const DepartureNudgeBanner: React.FC<Props> = ({
  minutesUntilDeparture,
  eventTitle,
  targetArrivalTime,
  status,
  onPress,
}) => {
  const getBadgeStyle = () => {
    switch (status) {
      case 'LEAVE_NOW':
      case 'LATE':
        return { bg: 'rgba(255, 68, 68, 0.2)', border: '#ff4444', text: '#ff4444' };
      case 'LEAVE_SOON':
        return { bg: 'rgba(255, 140, 0, 0.2)', border: '#ff8c00', text: '#ffa500' };
      default:
        return { bg: 'rgba(0, 229, 255, 0.2)', border: '#00e5ff', text: '#00e5ff' };
    }
  };

  const badge = getBadgeStyle();
  const titleText = minutesUntilDeparture <= 0 ? 'LEAVE NOW' : `LEAVE IN ${minutesUntilDeparture} MINS`;

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.container}>
      <View style={[styles.glowBorder, { borderColor: badge.border, backgroundColor: badge.bg }]}>
        <View style={styles.headerRow}>
          <View style={[styles.iconCircle, { backgroundColor: badge.border }]}>
            <Ionicons name="notifications" size={16} color="#0c0f14" />
          </View>
          <Text style={[styles.nudgeTitle, { color: badge.text }]}>{titleText}</Text>
        </View>

        <Text style={styles.eventText} numberOfLines={1}>
          {eventTitle}
        </Text>
        <Text style={styles.targetArrivalText}>
          Target Arrival: {targetArrivalTime}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 10,
  },
  glowBorder: {
    borderWidth: 1.5,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    shadowColor: '#ff8c00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  nudgeTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  eventText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  targetArrivalText: {
    color: '#a0aec0',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
});
