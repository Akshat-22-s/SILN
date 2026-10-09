import React, { useState } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { DepartureNudgeBanner } from '../components/DepartureNudgeBanner';
import { NavigationCard } from '../components/NavigationCard';
import { RerouteDetourModal } from '../components/RerouteDetourModal';
import { RerouteProposal, RouteInfo } from '../types';

interface Props {
  route: RouteInfo;
  eventTitle: string;
  targetArrivalTime: string;
  minutesUntilDeparture: number;
}

const { width } = Dimensions.get('window');

export const ActiveNavigationScreen: React.FC<Props> = ({
  route,
  eventTitle,
  targetArrivalTime,
  minutesUntilDeparture,
}) => {
  const [activeRoute, setActiveRoute] = useState<RouteInfo>(route);
  const [detourProposal, setDetourProposal] = useState<RerouteProposal | null>({
    reason: 'Accident ahead on Expressway (+8 min delay). Detour via Service Lane saves 6 minutes. Tap to switch.',
    currentDelayMins: 8,
    alternateRoute: {
      ...route,
      summary: 'Service Lane via NH-24 Bypass',
      totalDurationMins: Math.max(15, route.totalDurationMins - 6),
      trafficDelayMins: 2,
      trafficCondition: 'light',
    },
    timeSavedMins: 6,
    deepLink: 'https://www.google.com/maps/dir/?api=1&destination=28.495,77.0895&travelmode=driving',
  });

  const handleAcceptDetour = () => {
    if (detourProposal) {
      setActiveRoute(detourProposal.alternateRoute);
      setDetourProposal(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* 3D GPS Navigation Map Simulator */}
      <View style={styles.mapCanvas}>
        {/* Simulated Grid Road Network */}
        <View style={styles.gridLineHorizontal1} />
        <View style={styles.gridLineHorizontal2} />
        <View style={styles.gridLineVertical1} />
        <View style={styles.gridLineVertical2} />

        {/* Traffic Heatmap Congested Segment (Red & Orange) */}
        <View style={styles.congestionSegmentRed} />
        <View style={styles.congestionSegmentOrange} />

        {/* Glowing Active Route Polyline (Cyan/Neon) */}
        <View style={styles.routePolylineSegment1} />
        <View style={styles.routePolylineSegment2} />

        {/* User GPS Location Beacon */}
        <View style={styles.gpsBeaconHalo}>
          <View style={styles.gpsBeaconCore} />
        </View>

        {/* Destination Pin */}
        <View style={styles.destPinBeacon}>
          <View style={styles.destPinCore} />
        </View>
      </View>

      {/* Top Departure Nudge Card */}
      <View style={styles.topNudgePositioner}>
        <DepartureNudgeBanner
          minutesUntilDeparture={minutesUntilDeparture}
          eventTitle={eventTitle}
          targetArrivalTime={targetArrivalTime}
          status="LEAVE_SOON"
        />
      </View>

      {/* Floating Detour Modal (if bottleneck detected) */}
      {detourProposal && (
        <View style={styles.detourPositioner}>
          <RerouteDetourModal
            proposal={detourProposal}
            onAccept={handleAcceptDetour}
            onDismiss={() => setDetourProposal(null)}
          />
        </View>
      )}

      {/* Bottom Turn-by-Turn Navigation HUD Card */}
      <View style={styles.bottomHudPositioner}>
        <NavigationCard
          route={activeRoute}
          parkingBufferMins={5}
          onStartInAppNav={() => {}}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d12',
    position: 'relative',
    height: '100%',
    width: '100%',
    overflow: 'hidden',
  },
  mapCanvas: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0c1017',
    overflow: 'hidden',
  },
  gridLineHorizontal1: {
    position: 'absolute',
    top: '35%',
    left: 0,
    right: 0,
    height: 14,
    backgroundColor: '#161e2b',
  },
  gridLineHorizontal2: {
    position: 'absolute',
    top: '60%',
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: '#161e2b',
  },
  gridLineVertical1: {
    position: 'absolute',
    left: '30%',
    top: 0,
    bottom: 0,
    width: 14,
    backgroundColor: '#161e2b',
  },
  gridLineVertical2: {
    position: 'absolute',
    left: '70%',
    top: 0,
    bottom: 0,
    width: 10,
    backgroundColor: '#161e2b',
  },
  congestionSegmentRed: {
    position: 'absolute',
    top: '34%',
    left: '30%',
    width: 120,
    height: 16,
    backgroundColor: 'rgba(255, 68, 68, 0.7)',
    borderRadius: 8,
    shadowColor: '#ff4444',
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  congestionSegmentOrange: {
    position: 'absolute',
    top: '34%',
    left: '58%',
    width: 90,
    height: 16,
    backgroundColor: 'rgba(255, 183, 3, 0.7)',
    borderRadius: 8,
  },
  routePolylineSegment1: {
    position: 'absolute',
    bottom: 220,
    left: '48%',
    width: 8,
    height: 200,
    backgroundColor: '#00e5ff',
    shadowColor: '#00e5ff',
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 8,
  },
  routePolylineSegment2: {
    position: 'absolute',
    bottom: 416,
    left: '48%',
    width: 120,
    height: 8,
    backgroundColor: '#00e5ff',
    shadowColor: '#00e5ff',
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  gpsBeaconHalo: {
    position: 'absolute',
    bottom: 230,
    left: '48%',
    marginLeft: -14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 229, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsBeaconCore: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#00e5ff',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  destPinBeacon: {
    position: 'absolute',
    bottom: 406,
    left: '78%',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 68, 68, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  destPinCore: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#ff4444',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  topNudgePositioner: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
  },
  detourPositioner: {
    position: 'absolute',
    top: 130,
    left: 0,
    right: 0,
  },
  bottomHudPositioner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
