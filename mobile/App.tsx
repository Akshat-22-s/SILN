import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';

// Web CSS reset to ensure full viewport height and prevent white background collapse
if (typeof document !== 'undefined') {
  const existing = document.getElementById('siln-web-reset');
  if (!existing) {
    const style = document.createElement('style');
    style.id = 'siln-web-reset';
    style.innerHTML = `
      html, body, #root {
        height: 100% !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background-color: #05080c !important;
        overflow: hidden !important;
      }
    `;
    document.head.appendChild(style);
  }
}
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { apiClient } from './src/api/client';
import { CalendarEvent, RouteInfo, TravelMode, TripPlanResponse } from './src/types';
import { UpcomingTripsScreen } from './src/screens/UpcomingTripsScreen';
import { ActiveNavigationScreen } from './src/screens/ActiveNavigationScreen';
import { MetroTransitCard } from './src/components/MetroTransitCard';
import { WeatherImpactCard } from './src/components/WeatherImpactCard';
import { LiveActivityWidgetView } from './src/components/LiveActivityWidgetView';

type Tab = 'nav' | 'metro' | 'trips' | 'weather' | 'widget';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('nav');
  const [trips, setTrips] = useState<CalendarEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [currentPlan, setCurrentPlan] = useState<TripPlanResponse | null>(null);
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');
  const [serverOnline, setServerOnline] = useState<boolean>(false);

  useEffect(() => {
    // Initial fetch of upcoming trips & health check
    apiClient.checkHealth().then(setServerOnline);
    apiClient.getUpcomingTrips().then((events) => {
      setTrips(events);
      if (events.length > 0) {
        setSelectedEvent(events[0]);
        apiClient.planTrip(events[0].location || events[0].title, travelMode).then(setCurrentPlan);
      }
    });
  }, []);

  const handleSelectEvent = (event: CalendarEvent, mode: TravelMode) => {
    setSelectedEvent(event);
    setTravelMode(mode);
    apiClient.planTrip(event.location || event.title, mode).then(setCurrentPlan);
    if (mode === 'metro') {
      setActiveTab('metro');
    } else {
      setActiveTab('nav');
    }
  };

  const handleModeChange = (mode: TravelMode) => {
    setTravelMode(mode);
    if (selectedEvent) {
      apiClient.planTrip(selectedEvent.location || selectedEvent.title, mode).then(setCurrentPlan);
    }
    if (mode === 'metro') {
      setActiveTab('metro');
    }
  };

  const defaultRoute: RouteInfo = currentPlan?.calculation?.route || {
    mode: travelMode,
    summary: travelMode === 'metro' ? 'Blue Line Metro' : 'NH-24 via Expressway (Toll)',
    distanceMeters: 24500,
    durationMins: 30,
    trafficDelayMins: 6,
    totalDurationMins: 36,
    trafficCondition: 'moderate',
    tollsPresent: travelMode === 'driving',
    tollCost: 80,
    steps: [
      {
        instruction: 'Turn right onto Grand Trunk Rd',
        distanceMeters: 200,
        durationMins: 1,
        maneuver: 'turn-right',
        laneGuidance: 'Stay in right 2 lanes',
        startLocation: { lat: 28.6139, lng: 77.2090 },
        endLocation: { lat: 28.6145, lng: 77.2100 },
      },
    ],
    warnings: [],
  };

  const defaultWidget = currentPlan?.widget || {
    event_info: {
      title: selectedEvent?.title || 'Client Meeting',
      event_time: '14:00',
      target_arrival: '13:55',
    },
    departure_monitor: {
      status: 'LEAVE_SOON',
      minutes_until_departure: 7,
      departure_time: '13:16',
      mode: travelMode,
    },
    vehicle_navigation: {
      recommended_route: 'NH-24 via Expressway',
      estimated_drive_time_mins: 34,
      traffic_delay_mins: 6,
      tolls_present: true,
      parking_buffer_mins: 5,
      navigation_action: {
        deep_link: 'https://www.google.com/maps/dir/?api=1&destination=28.495,77.0895&travelmode=driving',
        first_maneuver: 'Turn right onto Grand Trunk Rd in 200m',
      },
    },
  };

  return (
    <View style={styles.webShellWrapper}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#090d12" />

        {/* App Navigation Bar Header */}
        <View style={styles.topNavbar}>
          <View style={styles.logoRow}>
            <Text style={styles.logoCompass}>🧭</Text>
            <View>
              <Text style={styles.logoTitle}>SILN</Text>
              <Text style={styles.logoTagline}>Should I Leave Now?</Text>
            </View>
          </View>

          <View style={styles.statusIndicatorRow}>
            <View style={[styles.statusDot, { backgroundColor: serverOnline ? '#2ea043' : '#00e5ff' }]} />
            <Text style={styles.statusText}>{serverOnline ? 'Backend Online' : 'Engine Ready'}</Text>
          </View>
        </View>

        {/* Screen Body */}
        <View style={styles.mainContent}>
          {activeTab === 'nav' && (
            <ActiveNavigationScreen
              route={defaultRoute}
              eventTitle={selectedEvent?.title || 'Client Meeting'}
              targetArrivalTime="1:55 PM"
              minutesUntilDeparture={currentPlan?.calculation?.minutesUntilDeparture ?? 7}
            />
          )}

          {activeTab === 'metro' && (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <MetroTransitCard
                trainHeadwayMins={12}
                departureTimeText="1:42 PM"
                nextTrainMins={4}
                platform="Platform 2"
                destinationName={selectedEvent?.title || 'Cyber City'}
              />
            </ScrollView>
          )}

          {activeTab === 'trips' && (
            <UpcomingTripsScreen
              events={trips}
              selectedEvent={selectedEvent}
              onSelectEvent={handleSelectEvent}
              activeMode={travelMode}
              onModeChange={handleModeChange}
            />
          )}

          {activeTab === 'weather' && (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <WeatherImpactCard
                weather={currentPlan?.calculation?.weather}
                onRecalculate={() => {
                  if (selectedEvent) {
                    apiClient.planTrip(selectedEvent.location || selectedEvent.title, travelMode).then(setCurrentPlan);
                  }
                }}
              />
            </ScrollView>
          )}

          {activeTab === 'widget' && (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <LiveActivityWidgetView widget={defaultWidget} />
            </ScrollView>
          )}
        </View>

        {/* Bottom Floating Navigation Tabs */}
        <View style={styles.bottomTabBar}>
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'nav' && styles.tabItemActive]}
            onPress={() => setActiveTab('nav')}
          >
            <Ionicons name="navigate" size={20} color={activeTab === 'nav' ? '#00e5ff' : '#8b949e'} />
            <Text style={[styles.tabLabel, activeTab === 'nav' && styles.tabLabelActive]}>Driving</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'metro' && styles.tabItemActive]}
            onPress={() => setActiveTab('metro')}
          >
            <MaterialCommunityIcons
              name="subway"
              size={20}
              color={activeTab === 'metro' ? '#00e5ff' : '#8b949e'}
            />
            <Text style={[styles.tabLabel, activeTab === 'metro' && styles.tabLabelActive]}>Metro</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'trips' && styles.tabItemActive]}
            onPress={() => setActiveTab('trips')}
          >
            <Ionicons name="calendar" size={20} color={activeTab === 'trips' ? '#00e5ff' : '#8b949e'} />
            <Text style={[styles.tabLabel, activeTab === 'trips' && styles.tabLabelActive]}>Trips</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'weather' && styles.tabItemActive]}
            onPress={() => setActiveTab('weather')}
          >
            <Ionicons name="cloud" size={20} color={activeTab === 'weather' ? '#00e5ff' : '#8b949e'} />
            <Text style={[styles.tabLabel, activeTab === 'weather' && styles.tabLabelActive]}>Weather</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'widget' && styles.tabItemActive]}
            onPress={() => setActiveTab('widget')}
          >
            <MaterialCommunityIcons
              name="widgets-outline"
              size={20}
              color={activeTab === 'widget' ? '#00e5ff' : '#8b949e'}
            />
            <Text style={[styles.tabLabel, activeTab === 'widget' && styles.tabLabelActive]}>Widget</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  webShellWrapper: {
    flex: 1,
    backgroundColor: '#05080c',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#090d12',
    height: '100%',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#1e2632',
    overflow: 'hidden',
  },
  topNavbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0d1117',
    borderBottomWidth: 1,
    borderBottomColor: '#21262d',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoCompass: {
    fontSize: 22,
  },
  logoTitle: {
    color: '#00e5ff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  logoTagline: {
    color: '#8b949e',
    fontSize: 10,
    fontWeight: '500',
  },
  statusIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161b22',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    color: '#c9d1d9',
    fontSize: 11,
    fontWeight: '600',
  },
  mainContent: {
    flex: 1,
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  scrollContent: {
    paddingVertical: 10,
  },
  bottomTabBar: {
    flexDirection: 'row',
    backgroundColor: '#0d1117',
    borderTopWidth: 1,
    borderTopColor: '#21262d',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: 10,
  },
  tabItemActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
  },
  tabLabel: {
    color: '#8b949e',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  tabLabelActive: {
    color: '#00e5ff',
    fontWeight: '800',
  },
});
