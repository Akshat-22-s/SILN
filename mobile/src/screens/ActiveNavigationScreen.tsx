import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  Animated,
  PanResponder,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { DepartureNudgeBanner } from '../components/DepartureNudgeBanner';
import { NavigationCard } from '../components/NavigationCard';
import { RerouteDetourModal } from '../components/RerouteDetourModal';
import { RouteSelectorCard } from '../components/RouteSelectorCard';
import { RerouteProposal, RouteInfo } from '../types';

interface Props {
  route: RouteInfo;
  eventTitle: string;
  targetArrivalTime: string;
  minutesUntilDeparture: number;
  routes?: RouteInfo[];
  onSelectRoute?: (route: RouteInfo) => void;
  onOpenPlanner?: () => void;
}

const { width } = Dimensions.get('window');

export const ActiveNavigationScreen: React.FC<Props> = ({
  route,
  eventTitle,
  targetArrivalTime,
  minutesUntilDeparture,
  routes,
  onSelectRoute,
  onOpenPlanner,
}) => {
  const [activeRoute, setActiveRoute] = useState<RouteInfo>(route);
  const [showRoutesBar, setShowRoutesBar] = useState<boolean>(false);
  const [showTrafficLayer, setShowTrafficLayer] = useState<boolean>(true);
  const [selectedWaypoint, setSelectedWaypoint] = useState<string | null>(null);

  // Active Google Maps-style Navigation Mode states
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [navMuted, setNavMuted] = useState<boolean>(false);
  const [distanceCountdown, setDistanceCountdown] = useState<number>(200);
  const [currentSpeed, setCurrentSpeed] = useState<number>(54);

  // Detour Proposal state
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

  // Animated Pan & Zoom values for the interactive map
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const scale = useRef(new Animated.Value(1)).current;
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const vehicleProgress = useRef(new Animated.Value(0)).current;

  // Sync route prop
  useEffect(() => {
    setActiveRoute(route);
  }, [route]);

  // Simulated vehicle movement & countdown during active navigation
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isNavigating) {
      // Loop vehicle forward pulse
      Animated.loop(
        Animated.sequence([
          Animated.timing(vehicleProgress, {
            toValue: 1,
            duration: 4000,
            useNativeDriver: false,
          }),
          Animated.timing(vehicleProgress, {
            toValue: 0,
            duration: 0,
            useNativeDriver: false,
          }),
        ])
      ).start();

      interval = setInterval(() => {
        setDistanceCountdown((prev) => (prev > 20 ? prev - 15 : 200));
        setCurrentSpeed(50 + Math.floor(Math.random() * 8));
      }, 1500);
    } else {
      vehicleProgress.setValue(0);
      setDistanceCountdown(200);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isNavigating]);

  // PanResponder to allow dragging anywhere on the map surface
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3;
      },
      onPanResponderGrant: () => {
        pan.setOffset({
          x: (pan.x as any)._value || 0,
          y: (pan.y as any)._value || 0,
        });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => {
        pan.flattenOffset();
      },
    })
  ).current;

  // Zoom In / Zoom Out
  const handleZoom = (direction: 'in' | 'out') => {
    const next = direction === 'in' ? Math.min(zoomLevel + 0.25, 2.2) : Math.max(zoomLevel - 0.25, 0.6);
    setZoomLevel(next);
    Animated.spring(scale, {
      toValue: next,
      friction: 7,
      useNativeDriver: false,
    }).start();
  };

  // Recenter map back to vehicle
  const handleRecenter = () => {
    Animated.parallel([
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 7, useNativeDriver: false }),
      Animated.spring(scale, { toValue: 1, friction: 7, useNativeDriver: false }),
    ]).start(() => {
      setZoomLevel(1);
      setSelectedWaypoint(null);
    });
  };

  // Directional pad manual nudging
  const handleNudgeMap = (dx: number, dy: number) => {
    Animated.spring(pan, {
      toValue: {
        x: ((pan.x as any)._value || 0) + dx,
        y: ((pan.y as any)._value || 0) + dy,
      },
      friction: 7,
      useNativeDriver: false,
    }).start();
  };

  const handleAcceptDetour = () => {
    if (detourProposal) {
      const selected = detourProposal.alternateRoute;
      setActiveRoute(selected);
      onSelectRoute?.(selected);
      setDetourProposal(null);
    }
  };

  const handleSelectAlternate = (selected: RouteInfo) => {
    setActiveRoute(selected);
    onSelectRoute?.(selected);
  };

  return (
    <View style={styles.container}>
      {/* ─── Interactive Draggable 3D GPS Map Canvas ─── */}
      <View style={styles.mapTouchContainer} {...panResponder.panHandlers}>
        <Animated.View
          style={[
            styles.mapDraggableCanvas,
            {
              transform: [
                { translateX: pan.x },
                { translateY: pan.y },
                { scale: scale },
              ],
            },
          ]}
        >
          {/* Subtle Grid Coords Background */}
          <View style={styles.gridCanvasWrapper}>
            <View style={styles.gridLineHorizontal1} />
            <View style={styles.gridLineHorizontal2} />
            <View style={styles.gridLineHorizontal3} />
            <View style={styles.gridLineVertical1} />
            <View style={styles.gridLineVertical2} />
            <View style={styles.gridLineVertical3} />
          </View>

          {/* Alternative Route Polyline (Outer Ring / Service Lane) */}
          <View style={styles.altRoutePolyline} />

          {/* Traffic Heatmap Congested Segments (when enabled) */}
          {showTrafficLayer && (
            <>
              <TouchableOpacity
                style={styles.congestionSegmentRed}
                onPress={() => setSelectedWaypoint('congestion')}
                activeOpacity={0.8}
              >
                <Text style={styles.congestionBadgeText}>+6m Slowdown</Text>
              </TouchableOpacity>
              <View style={styles.congestionSegmentOrange} />
            </>
          )}

          {/* Glowing Active Route Polyline (Neon Cyan) */}
          <View style={styles.routePolylineSegment1}>
            <View style={styles.chevronArrow1}>
              <Ionicons name="chevron-up" size={14} color="#05080c" />
            </View>
            <View style={styles.chevronArrow2}>
              <Ionicons name="chevron-up" size={14} color="#05080c" />
            </View>
          </View>
          <View style={styles.routePolylineSegment2} />

          {/* Interactive Waypoint 1: FASTag Toll Plaza */}
          <TouchableOpacity
            style={styles.waypointTollPlaza}
            onPress={() => setSelectedWaypoint('toll')}
            activeOpacity={0.8}
          >
            <View style={styles.waypointIconBadge}>
              <Text style={styles.waypointIconText}>₹</Text>
            </View>
            <View style={styles.waypointPill}>
              <Text style={styles.waypointPillTitle}>FASTag Plaza</Text>
              <Text style={styles.waypointPillSub}>₹80 Fee</Text>
            </View>
          </TouchableOpacity>

          {/* Interactive Waypoint 2: Detour Junction */}
          <TouchableOpacity
            style={styles.waypointDetourJunction}
            onPress={() => setSelectedWaypoint('detour')}
            activeOpacity={0.8}
          >
            <View style={[styles.waypointIconBadge, { backgroundColor: '#ffb703' }]}>
              <Ionicons name="git-merge" size={12} color="#0c0f14" />
            </View>
            <Text style={styles.waypointLabelSmall}>Service Lane</Text>
          </TouchableOpacity>

          {/* User GPS Vehicle Beacon */}
          <View style={styles.gpsBeaconHalo}>
            <View style={styles.gpsRadarRipple} />
            <View style={styles.gpsBeaconCore}>
              <Ionicons name="navigate" size={14} color="#0c0f14" />
            </View>
            <View style={styles.userBeaconBadge}>
              <Text style={styles.userBeaconText}>YOU</Text>
            </View>
          </View>

          {/* Destination 3D Pin */}
          <TouchableOpacity
            style={styles.destPinBeacon}
            onPress={() => setSelectedWaypoint('destination')}
            activeOpacity={0.8}
          >
            <View style={styles.destPinRipple} />
            <View style={styles.destPinCore}>
              <Ionicons name="flag" size={13} color="#ffffff" />
            </View>
            <View style={styles.destLabelCard}>
              <Text style={styles.destLabelTitle} numberOfLines={1}>
                {eventTitle || 'DLF Cyber City'}
              </Text>
              <Text style={styles.destLabelSub}>Target 1:55 PM</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* ─── Mode 1: Standard Trip Planning HUD (When not navigating) ─── */}
      {!isNavigating && (
        <>
          {/* Top Departure Nudge Card */}
          <View style={styles.topNudgePositioner}>
            <DepartureNudgeBanner
              minutesUntilDeparture={minutesUntilDeparture}
              eventTitle={eventTitle}
              targetArrivalTime={targetArrivalTime}
              status="LEAVE_SOON"
            />
          </View>

          {/* Floating Action Bar: Routes & Plan */}
          <View style={styles.floatingControlsRow}>
            {routes && routes.length > 1 && (
              <TouchableOpacity
                style={[styles.floatingActionBtn, showRoutesBar && styles.floatingActionBtnActive]}
                onPress={() => setShowRoutesBar(!showRoutesBar)}
                activeOpacity={0.8}
              >
                <Ionicons name="git-branch" size={15} color={showRoutesBar ? '#0c0f14' : '#00e5ff'} />
                <Text style={[styles.floatingActionText, showRoutesBar && styles.floatingActionTextActive]}>
                  {routes.length} Routes
                </Text>
              </TouchableOpacity>
            )}

            {onOpenPlanner && (
              <TouchableOpacity
                style={styles.floatingActionBtn}
                onPress={onOpenPlanner}
                activeOpacity={0.8}
              >
                <Ionicons name="calendar-outline" size={15} color="#00e5ff" />
                <Text style={styles.floatingActionText}>+ Plan</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Floating Route Options Bar (when toggled) */}
          {showRoutesBar && routes && routes.length > 0 && (
            <View style={styles.floatingRoutesOverlay}>
              <RouteSelectorCard
                routes={routes}
                selectedRoute={activeRoute}
                onSelectRoute={handleSelectAlternate}
                mode={activeRoute.mode}
              />
            </View>
          )}

          {/* Floating Detour Modal */}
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
              onStartInAppNav={() => setIsNavigating(true)}
            />
          </View>
        </>
      )}

      {/* ─── Mode 2: Google Maps Active Turn-by-Turn Cockpit ─── */}
      {isNavigating && (
        <View style={styles.activeNavOverlay}>
          {/* Top Google Maps Dark-Green Turn Banner */}
          <View style={styles.activeNavTopBanner}>
            <View style={styles.activeManeuverRow}>
              <View style={styles.activeArrowCircle}>
                <MaterialCommunityIcons name="arrow-top-right-thick" size={32} color="#00e676" />
              </View>
              <View style={styles.activeManeuverInfo}>
                <View style={styles.activeDistanceRow}>
                  <Text style={styles.activeDistanceNumber}>{distanceCountdown}</Text>
                  <Text style={styles.activeDistanceUnit}>m</Text>
                </View>
                <Text style={styles.activeInstructionText} numberOfLines={1}>
                  Turn right onto Grand Trunk Rd
                </Text>
                <Text style={styles.activeSubInstructionText} numberOfLines={1}>
                  Then merge onto NH-48 Expressway (Toll)
                </Text>
              </View>

              <TouchableOpacity
                style={styles.voiceMuteBtn}
                onPress={() => setNavMuted(!navMuted)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={navMuted ? 'volume-mute' : 'volume-high'}
                  size={20}
                  color={navMuted ? '#8b949e' : '#00e676'}
                />
              </TouchableOpacity>
            </View>

            {/* Lane Guidance */}
            <View style={styles.activeLaneGuidanceBar}>
              <View style={styles.laneArrowGroup}>
                <Ionicons name="arrow-up" size={14} color="#55606d" />
                <Ionicons name="arrow-up" size={14} color="#55606d" />
                <MaterialCommunityIcons name="arrow-top-right" size={16} color="#00e676" />
                <MaterialCommunityIcons name="arrow-top-right" size={16} color="#00e676" />
              </View>
              <Text style={styles.activeLaneNotice}>Stay in right 2 lanes for Expressway</Text>
            </View>
          </View>

          {/* Floating Speedometer & Speed Limit HUD */}
          <View style={styles.speedometerContainer}>
            <View style={styles.speedDialBox}>
              <Text style={styles.speedValue}>{currentSpeed}</Text>
              <Text style={styles.speedUnit}>km/h</Text>
            </View>
            <View style={styles.speedLimitSign}>
              <Text style={styles.speedLimitText}>60</Text>
            </View>
          </View>

          {/* Bottom Google Maps Navigation HUD Bar */}
          <View style={styles.activeNavBottomBar}>
            <View style={styles.navProgressRow}>
              <View>
                <View style={styles.timeRemainingRow}>
                  <Text style={styles.timeRemainingText}>33</Text>
                  <Text style={styles.timeRemainingUnit}>min</Text>
                </View>
                <Text style={styles.etaDistSubText}>
                  24.1 km • {targetArrivalTime || '1:55 PM'} arrival
                </Text>
              </View>

              {/* Navigation Action Buttons */}
              <View style={styles.navActionButtons}>
                <TouchableOpacity
                  style={styles.navIconBtn}
                  onPress={handleRecenter}
                  title="Recenter"
                >
                  <Ionicons name="locate" size={20} color="#00e5ff" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.navIconBtn}
                  onPress={() => handleZoom('out')}
                  title="Overview"
                >
                  <Ionicons name="globe-outline" size={20} color="#c9d1d9" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.exitNavBtn}
                  onPress={() => setIsNavigating(false)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="close" size={18} color="#ffffff" />
                  <Text style={styles.exitNavBtnText}>Exit</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Live Buffer Status */}
            <View style={styles.liveBufferNotice}>
              <Ionicons name="shield-checkmark" size={14} color="#00e676" />
              <Text style={styles.liveBufferNoticeText}>
                Smart Departure Lock: Arriving 5m before meeting
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* ─── Interactive Drag Pad & Map Tools (Available in Both Modes) ─── */}
      <View style={[styles.dragPadContainer, isNavigating && styles.dragPadContainerNav]}>
        {/* Zoom Controls */}
        <View style={styles.zoomControlsColumn}>
          <TouchableOpacity
            style={styles.mapToolBtn}
            onPress={() => handleZoom('in')}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={20} color="#00e5ff" />
          </TouchableOpacity>
          <View style={styles.zoomDivider} />
          <TouchableOpacity
            style={styles.mapToolBtn}
            onPress={() => handleZoom('out')}
            activeOpacity={0.7}
          >
            <Ionicons name="remove" size={20} color="#00e5ff" />
          </TouchableOpacity>
        </View>

        {/* Recenter & Traffic Layer Toggle */}
        <View style={styles.layerControlsColumn}>
          <TouchableOpacity
            style={[styles.mapToolBtn, styles.recenterBtn]}
            onPress={handleRecenter}
            activeOpacity={0.7}
          >
            <Ionicons name="compass" size={20} color="#00e5ff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mapToolBtn, showTrafficLayer && styles.trafficActiveBtn]}
            onPress={() => setShowTrafficLayer(!showTrafficLayer)}
            activeOpacity={0.7}
          >
            <Ionicons
              name="car-sport"
              size={18}
              color={showTrafficLayer ? '#ff4444' : '#8b949e'}
            />
          </TouchableOpacity>
        </View>

        {/* Directional Nudge Pad (Manual Map Pan) */}
        <View style={styles.nudgePadBox}>
          <TouchableOpacity
            style={styles.nudgeArrowUp}
            onPress={() => handleNudgeMap(0, 60)}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-up" size={14} color="#00e5ff" />
          </TouchableOpacity>
          <View style={styles.nudgePadMidRow}>
            <TouchableOpacity
              style={styles.nudgeArrowLeft}
              onPress={() => handleNudgeMap(60, 0)}
              activeOpacity={0.6}
            >
              <Ionicons name="caret-back" size={14} color="#00e5ff" />
            </TouchableOpacity>
            <View style={styles.nudgeCenterIndicator}>
              <Text style={styles.nudgeCenterText}>PAN</Text>
            </View>
            <TouchableOpacity
              style={styles.nudgeArrowRight}
              onPress={() => handleNudgeMap(-60, 0)}
              activeOpacity={0.6}
            >
              <Ionicons name="caret-forward" size={14} color="#00e5ff" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.nudgeArrowDown}
            onPress={() => handleNudgeMap(0, -60)}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-down" size={14} color="#00e5ff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Waypoint Info Popup Card (When user taps a road marker) */}
      {selectedWaypoint && (
        <View style={styles.waypointTooltipCard}>
          <View style={styles.tooltipHeader}>
            <Text style={styles.tooltipTitle}>
              {selectedWaypoint === 'congestion'
                ? '⚠️ Congestion Ahead'
                : selectedWaypoint === 'toll'
                ? '💳 Expressway FASTag Plaza'
                : selectedWaypoint === 'detour'
                ? '🔀 Service Lane Detour'
                : '📍 Destination Target'}
            </Text>
            <TouchableOpacity onPress={() => setSelectedWaypoint(null)}>
              <Ionicons name="close-circle" size={18} color="#8b949e" />
            </TouchableOpacity>
          </View>
          <Text style={styles.tooltipDesc}>
            {selectedWaypoint === 'congestion'
              ? 'Heavy traffic between km 8 and km 14. Average speed: 28 km/h. +6 mins buffer allocated.'
              : selectedWaypoint === 'toll'
              ? 'Automatic electronic toll collection via FASTag lane. Deducting ₹80. Zero dwell time.'
              : selectedWaypoint === 'detour'
              ? 'Bypass traffic jam by diverting into outer service lane. Saves 6 minutes.'
              : `${eventTitle || 'DLF Cyber City'} • Arrive by ${targetArrivalTime}. +5m indoor walking buffer included.`}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070a0e',
    position: 'relative',
    height: '100%',
    width: '100%',
    overflow: 'hidden',
  },
  mapTouchContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#080d14',
    overflow: 'hidden',
  },
  mapDraggableCanvas: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  gridCanvasWrapper: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLineHorizontal1: {
    position: 'absolute',
    top: '28%',
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: '#121822',
  },
  gridLineHorizontal2: {
    position: 'absolute',
    top: '55%',
    left: 0,
    right: 0,
    height: 14,
    backgroundColor: '#121822',
  },
  gridLineHorizontal3: {
    position: 'absolute',
    top: '78%',
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: '#0f141c',
  },
  gridLineVertical1: {
    position: 'absolute',
    left: '26%',
    top: 0,
    bottom: 0,
    width: 14,
    backgroundColor: '#121822',
  },
  gridLineVertical2: {
    position: 'absolute',
    left: '68%',
    top: 0,
    bottom: 0,
    width: 14,
    backgroundColor: '#121822',
  },
  gridLineVertical3: {
    position: 'absolute',
    left: '88%',
    top: 0,
    bottom: 0,
    width: 8,
    backgroundColor: '#0f141c',
  },
  altRoutePolyline: {
    position: 'absolute',
    bottom: 230,
    left: '26%',
    width: 6,
    height: 320,
    backgroundColor: 'rgba(0, 229, 255, 0.25)',
    borderStyle: 'dashed',
  },
  congestionSegmentRed: {
    position: 'absolute',
    top: '27%',
    left: '26%',
    width: 150,
    height: 18,
    backgroundColor: 'rgba(255, 51, 85, 0.85)',
    borderRadius: 9,
    shadowColor: '#ff3355',
    shadowOpacity: 0.9,
    shadowRadius: 12,
    elevation: 8,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  congestionBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  congestionSegmentOrange: {
    position: 'absolute',
    top: '27%',
    left: '60%',
    width: 80,
    height: 18,
    backgroundColor: 'rgba(255, 183, 3, 0.85)',
    borderRadius: 9,
  },
  routePolylineSegment1: {
    position: 'absolute',
    bottom: 230,
    left: '48%',
    width: 10,
    height: 220,
    backgroundColor: '#00e5ff',
    shadowColor: '#00e5ff',
    shadowOpacity: 0.95,
    shadowRadius: 10,
    elevation: 9,
    borderRadius: 5,
  },
  chevronArrow1: {
    position: 'absolute',
    top: 40,
    left: -2,
  },
  chevronArrow2: {
    position: 'absolute',
    top: 130,
    left: -2,
  },
  routePolylineSegment2: {
    position: 'absolute',
    bottom: 440,
    left: '48%',
    width: 140,
    height: 10,
    backgroundColor: '#00e5ff',
    shadowColor: '#00e5ff',
    shadowOpacity: 0.95,
    shadowRadius: 10,
    borderRadius: 5,
  },
  waypointTollPlaza: {
    position: 'absolute',
    bottom: 330,
    left: '52%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#ffb703',
    borderRadius: 14,
    padding: 3,
    paddingRight: 8,
    gap: 6,
    shadowColor: '#ffb703',
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  waypointIconBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ffb703',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waypointIconText: {
    color: '#0c0f14',
    fontSize: 12,
    fontWeight: '900',
  },
  waypointPill: {},
  waypointPillTitle: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  waypointPillSub: {
    color: '#ffb703',
    fontSize: 8,
    fontWeight: '700',
  },
  waypointDetourJunction: {
    position: 'absolute',
    bottom: 270,
    left: '32%',
    alignItems: 'center',
  },
  waypointLabelSmall: {
    color: '#8b949e',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
  },
  gpsBeaconHalo: {
    position: 'absolute',
    bottom: 230,
    left: '48%',
    marginLeft: -15,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 229, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsRadarRipple: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 229, 255, 0.4)',
  },
  gpsBeaconCore: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#00e5ff',
    borderWidth: 3,
    borderColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#00e5ff',
    shadowOpacity: 1,
    shadowRadius: 8,
  },
  userBeaconBadge: {
    position: 'absolute',
    bottom: -16,
    backgroundColor: '#00e5ff',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  userBeaconText: {
    color: '#0c0f14',
    fontSize: 8,
    fontWeight: '900',
  },
  destPinBeacon: {
    position: 'absolute',
    bottom: 430,
    left: '78%',
    alignItems: 'center',
  },
  destPinRipple: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 51, 85, 0.25)',
    top: -6,
  },
  destPinCore: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ff3355',
    borderWidth: 2,
    borderColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ff3355',
    shadowOpacity: 0.9,
    shadowRadius: 10,
  },
  destLabelCard: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
    maxWidth: 120,
    alignItems: 'center',
  },
  destLabelTitle: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  destLabelSub: {
    color: '#00e5ff',
    fontSize: 8,
    fontWeight: '600',
  },
  topNudgePositioner: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
  },
  floatingControlsRow: {
    position: 'absolute',
    top: 86,
    right: 16,
    flexDirection: 'row',
    gap: 8,
    zIndex: 20,
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(13, 17, 23, 0.92)',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  floatingActionBtnActive: {
    backgroundColor: '#00e5ff',
    borderColor: '#00e5ff',
  },
  floatingActionText: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '700',
  },
  floatingActionTextActive: {
    color: '#0c0f14',
    fontWeight: '800',
  },
  floatingRoutesOverlay: {
    position: 'absolute',
    bottom: 236,
    left: 0,
    right: 0,
    zIndex: 15,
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
  // ─── Active Google Maps Navigation Cockpit Styles ───
  activeNavOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  activeNavTopBanner: {
    backgroundColor: '#082517',
    borderBottomWidth: 2,
    borderBottomColor: '#00e676',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.7,
    shadowRadius: 10,
    elevation: 12,
  },
  activeManeuverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  activeArrowCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 230, 118, 0.15)',
    borderWidth: 2,
    borderColor: '#00e676',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeManeuverInfo: {
    flex: 1,
  },
  activeDistanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  activeDistanceNumber: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  activeDistanceUnit: {
    color: '#00e676',
    fontSize: 15,
    fontWeight: '800',
  },
  activeInstructionText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  activeSubInstructionText: {
    color: '#8b949e',
    fontSize: 11,
    marginTop: 2,
  },
  voiceMuteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#123824',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeLaneGuidanceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#05180f',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  laneArrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeLaneNotice: {
    color: '#00e676',
    fontSize: 10,
    fontWeight: '700',
  },
  speedometerContainer: {
    position: 'absolute',
    top: 140,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 10,
  },
  speedDialBox: {
    backgroundColor: 'rgba(13, 17, 23, 0.92)',
    borderWidth: 2,
    borderColor: '#00e5ff',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    shadowColor: '#00e5ff',
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  speedValue: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  speedUnit: {
    color: '#00e5ff',
    fontSize: 9,
    fontWeight: '800',
  },
  speedLimitSign: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ffffff',
    borderWidth: 3,
    borderColor: '#ff3344',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  speedLimitText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: '900',
  },
  activeNavBottomBar: {
    backgroundColor: '#0d1117',
    borderTopWidth: 1,
    borderTopColor: '#21262d',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  navProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeRemainingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  timeRemainingText: {
    color: '#00e676',
    fontSize: 28,
    fontWeight: '900',
  },
  timeRemainingUnit: {
    color: '#00e676',
    fontSize: 14,
    fontWeight: '800',
  },
  etaDistSubText: {
    color: '#8b949e',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  navActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#da3633',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 4,
  },
  exitNavBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  liveBufferNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#161b22',
  },
  liveBufferNoticeText: {
    color: '#00e676',
    fontSize: 11,
    fontWeight: '600',
  },
  // ─── Floating Drag Pad & Map Tools ───
  dragPadContainer: {
    position: 'absolute',
    right: 14,
    bottom: 250,
    alignItems: 'center',
    gap: 10,
    zIndex: 30,
  },
  dragPadContainerNav: {
    bottom: 120,
  },
  zoomControlsColumn: {
    backgroundColor: 'rgba(13, 17, 23, 0.92)',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 14,
    overflow: 'hidden',
  },
  zoomDivider: {
    height: 1,
    backgroundColor: '#21262d',
  },
  layerControlsColumn: {
    gap: 6,
  },
  mapToolBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(13, 17, 23, 0.92)',
    borderWidth: 1,
    borderColor: '#30363d',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  recenterBtn: {
    borderColor: '#00e5ff',
  },
  trafficActiveBtn: {
    backgroundColor: 'rgba(255, 68, 68, 0.15)',
    borderColor: '#ff4444',
  },
  nudgePadBox: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: 'rgba(13, 17, 23, 0.95)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 229, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
    shadowColor: '#00e5ff',
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  nudgePadMidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 4,
  },
  nudgeArrowUp: {
    padding: 2,
  },
  nudgeArrowDown: {
    padding: 2,
  },
  nudgeArrowLeft: {
    padding: 2,
  },
  nudgeArrowRight: {
    padding: 2,
  },
  nudgeCenterIndicator: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#161b22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nudgeCenterText: {
    color: '#00e5ff',
    fontSize: 7,
    fontWeight: '900',
  },
  waypointTooltipCard: {
    position: 'absolute',
    top: 170,
    left: 20,
    right: 20,
    backgroundColor: '#161b22',
    borderWidth: 1.5,
    borderColor: '#00e5ff',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#00e5ff',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    zIndex: 40,
  },
  tooltipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  tooltipTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  tooltipDesc: {
    color: '#c9d1d9',
    fontSize: 12,
    lineHeight: 17,
  },
});