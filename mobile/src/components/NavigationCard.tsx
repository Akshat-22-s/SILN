import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { RouteInfo } from '../types';

interface Props {
  route: RouteInfo;
  parkingBufferMins?: number;
  destinationCoords?: { lat: number; lng: number };
  onStartInAppNav?: () => void;
}

export const NavigationCard: React.FC<Props> = ({
  route,
  parkingBufferMins = 5,
  destinationCoords = { lat: 28.4950, lng: 77.0895 },
  onStartInAppNav,
}) => {
  const currentStep = route.steps[0] || {
    instruction: 'Proceed to recommended route',
    distanceMeters: 200,
    durationMins: 1,
    maneuver: 'turn-right',
    laneGuidance: 'Stay in right 2 lanes',
  };

  const openGoogleMaps = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destinationCoords.lat},${destinationCoords.lng}&travelmode=driving`;
    Linking.openURL(url).catch(() => {});
  };

  const openAppleMaps = () => {
    const url = `maps://?daddr=${destinationCoords.lat},${destinationCoords.lng}&dirflg=d`;
    Linking.openURL(url).catch(() => {});
  };

  const openWaze = () => {
    const url = `https://waze.com/ul?ll=${destinationCoords.lat},${destinationCoords.lng}&navigate=yes`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.cardContainer}>
      <View style={styles.handleBar} />

      {/* Maneuver Header */}
      <View style={styles.maneuverRow}>
        <View style={styles.maneuverIconBox}>
          <MaterialCommunityIcons name="arrow-top-right-bold-outline" size={32} color="#00e5ff" />
        </View>
        <View style={styles.maneuverTextBox}>
          <Text style={styles.maneuverTitle}>{currentStep.instruction}</Text>
          <Text style={styles.maneuverSub}>{currentStep.distanceMeters}m ahead</Text>
        </View>
        {/* Lane Guidance */}
        <View style={styles.laneGuidanceBox}>
          <View style={styles.laneArrowRow}>
            <Ionicons name="arrow-up" size={14} color="#555" />
            <Ionicons name="arrow-up" size={16} color="#00e5ff" />
            <MaterialCommunityIcons name="arrow-top-right" size={16} color="#00e5ff" />
          </View>
          <Text style={styles.laneText}>Right 2</Text>
        </View>
      </View>

      {/* Route Time & Distance */}
      <View style={styles.metricsRow}>
        <Text style={styles.timeHighlight}>{route.totalDurationMins} min</Text>
        <Text style={styles.distHighlight}>({(route.distanceMeters / 1000).toFixed(1)} km)</Text>
      </View>
      <Text style={styles.viaRouteText}>via {route.summary}</Text>

      {/* Dynamic Buffers & Alerts row */}
      <View style={styles.badgesRow}>
        {parkingBufferMins > 0 && (
          <View style={styles.bufferPill}>
            <Ionicons name="car-outline" size={14} color="#00e5ff" />
            <Text style={styles.bufferText}>+{parkingBufferMins}m Parking Buffer</Text>
          </View>
        )}

        {route.tollsPresent && (
          <View style={styles.tollPill}>
            <Text style={styles.tollText}>TOLL</Text>
          </View>
        )}

        {route.trafficDelayMins > 0 && (
          <View style={styles.trafficPill}>
            <Text style={styles.trafficText}>+{route.trafficDelayMins}m Traffic</Text>
          </View>
        )}
      </View>

      {/* Action Buttons: In-App HUD + One-Tap External Handoffs */}
      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.primaryNavBtn} onPress={onStartInAppNav}>
          <Ionicons name="navigate" size={18} color="#0c0f14" />
          <Text style={styles.primaryNavBtnText}>Start Navigation</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.handoffBtn} onPress={openGoogleMaps}>
          <MaterialCommunityIcons name="google-maps" size={24} color="#4285F4" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.handoffBtn} onPress={openAppleMaps}>
          <Ionicons name="map" size={22} color="#00e5ff" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.handoffBtn} onPress={openWaze}>
          <MaterialCommunityIcons name="waze" size={24} color="#33ccff" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#161b22',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderWidth: 1,
    borderColor: '#21262d',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 12,
  },
  handleBar: {
    width: 44,
    height: 4,
    backgroundColor: '#30363d',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  maneuverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  maneuverIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  maneuverTextBox: {
    flex: 1,
  },
  maneuverTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  maneuverSub: {
    color: '#8b949e',
    fontSize: 12,
    marginTop: 2,
  },
  laneGuidanceBox: {
    alignItems: 'center',
    backgroundColor: '#0d1117',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  laneArrowRow: {
    flexDirection: 'row',
    gap: 4,
  },
  laneText: {
    color: '#00e5ff',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  timeHighlight: {
    color: '#2ea043',
    fontSize: 26,
    fontWeight: '800',
    marginRight: 8,
  },
  distHighlight: {
    color: '#8b949e',
    fontSize: 15,
    fontWeight: '600',
  },
  viaRouteText: {
    color: '#c9d1d9',
    fontSize: 13,
    marginBottom: 12,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  bufferPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
    gap: 5,
  },
  bufferText: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '600',
  },
  tollPill: {
    backgroundColor: '#ffb703',
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  tollText: {
    color: '#000',
    fontSize: 11,
    fontWeight: '800',
  },
  trafficPill: {
    backgroundColor: 'rgba(255, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#ff4444',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  trafficText: {
    color: '#ff4444',
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryNavBtn: {
    flex: 1,
    height: 48,
    backgroundColor: '#00e5ff',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryNavBtnText: {
    color: '#0c0f14',
    fontSize: 15,
    fontWeight: '800',
  },
  handoffBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
