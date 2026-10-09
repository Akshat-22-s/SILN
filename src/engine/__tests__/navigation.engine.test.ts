import { navigationEngine } from '../navigation.engine';
import { RouteInfo } from '../../types';

describe('VehicleNavigationEngine', () => {
  const mockRoute: RouteInfo = {
    mode: 'driving',
    summary: 'NH-24 via Expressway',
    distanceMeters: 25000,
    durationMins: 30,
    trafficDelayMins: 6,
    totalDurationMins: 36,
    trafficCondition: 'moderate',
    tollsPresent: true,
    tollCost: 80,
    steps: [
      {
        instruction: 'Turn right onto Grand Trunk Rd',
        distanceMeters: 200,
        durationMins: 1,
        maneuver: 'turn-right',
        laneGuidance: 'Stay in right lane',
        startLocation: { lat: 28.6139, lng: 77.2090 },
        endLocation: { lat: 28.6145, lng: 77.2100 },
      },
      {
        instruction: 'Continue onto Expressway for 20 km',
        distanceMeters: 20000,
        durationMins: 25,
        maneuver: 'straight',
        startLocation: { lat: 28.6145, lng: 77.2100 },
        endLocation: { lat: 28.5000, lng: 77.1000 },
      },
      {
        instruction: 'Take exit towards Cyber City',
        distanceMeters: 500,
        durationMins: 2,
        maneuver: 'highway-exit',
        startLocation: { lat: 28.5000, lng: 77.1000 },
        endLocation: { lat: 28.4950, lng: 77.0895 },
      },
    ],
    warnings: ['Tolls on route'],
  };

  const tripId = 'trip_test_01';

  afterEach(() => {
    navigationEngine.endNavigation(tripId);
  });

  it('should start a navigation session and track current progress', () => {
    const session = navigationEngine.startNavigation(
      tripId,
      { lat: 28.6139, lng: 77.2090 },
      mockRoute,
    );

    expect(session.status).toBe('navigating');
    expect(session.currentStepIndex).toBe(0);
    expect(session.route.summary).toBe('NH-24 via Expressway');
  });

  it('should advance navigation step when user reaches maneuver waypoint', async () => {
    navigationEngine.startNavigation(
      tripId,
      { lat: 28.6139, lng: 77.2090 },
      mockRoute,
    );

    // Update location near end of first step (within 40m)
    const update = await navigationEngine.updateLocation(
      tripId,
      { lat: 28.6145, lng: 77.2100 },
      { lat: 28.4950, lng: 77.0895 },
    );

    expect(update).not.toBeNull();
    const session = navigationEngine.getSession(tripId);
    expect(session?.currentStepIndex).toBe(1);
    expect(update?.currentStep.instruction).toContain('Continue onto Expressway');
  });

  it('should generate multi-app deep links for Google Maps, Apple Maps, and Waze', () => {
    const dest = { lat: 28.4950, lng: 77.0895 };
    const links = navigationEngine.generateDeepLinks(dest, 'DLF Cyber City');

    expect(links).toHaveLength(3);

    const google = links.find((l) => l.app === 'google_maps');
    expect(google).toBeDefined();
    expect(google?.url).toContain('28.495');
    expect(google?.url).toContain('travelmode=driving');

    const apple = links.find((l) => l.app === 'apple_maps');
    expect(apple).toBeDefined();
    expect(apple?.url).toContain('maps://');

    const waze = links.find((l) => l.app === 'waze');
    expect(waze).toBeDefined();
    expect(waze?.url).toContain('waze.com/ul');
  });
});
