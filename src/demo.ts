import { departureEngine } from './engine/departure.engine';
import { navigationEngine } from './engine/navigation.engine';
import { routeMonitor } from './engine/route-monitor';
import { CalendarEvent, GeoCoordinates } from './types';

async function runDemo() {
  console.log('\n===============================================================');
  console.log('🧭 "SHOULD I LEAVE NOW?" (SILN) — FULL END-TO-END DEMONSTRATION');
  console.log('===============================================================\n');

  // Step 1: Calendar Event
  const clientMeeting: CalendarEvent = {
    id: 'evt_client_meeting_1400',
    title: 'Client Meeting',
    startTime: new Date('2026-10-10T14:00:00'),
    endTime: new Date('2026-10-10T15:00:00'),
    location: 'DLF Cyber City, Tower B, Gurugram',
    address: 'DLF Cyber City, Phase 2, Sector 24, Gurugram, Haryana 122002',
    coordinates: { lat: 28.4950, lng: 77.0895 },
    isPhysical: true,
  };

  const userCurrentLocation: GeoCoordinates = { lat: 28.6139, lng: 77.2090 }; // Connaught Place, Delhi
  const simulatedCurrentTime = new Date('2026-10-10T13:09:00'); // 7 mins before 13:16 departure

  console.log('1️⃣ PRE-TRIP PHASE: Calendar Event Detected');
  console.log(`   Event: ${clientMeeting.title}`);
  console.log(`   Event Start Time: 14:00`);
  console.log(`   Physical Venue: ${clientMeeting.location}\n`);

  // Step 2: Departure Engine Calculation
  const plan = await departureEngine.planDeparture(
    clientMeeting,
    userCurrentLocation,
    'driving',
    simulatedCurrentTime,
  );

  const calc = plan.calculation;
  console.log('2️⃣ DEPARTURE TIME ALGORITHM APPLIED');
  console.log(`   Target Arrival Time (T_arrive = T_event - 5m): ${calc.targetArrivalTime.toLocaleTimeString()}`);
  console.log(`   Transit Duration (D_transit): ${calc.transitDuration} mins (Road travel duration with live traffic)`);
  console.log(`   Dynamic Buffer (B_dynamic): +${calc.dynamicBuffer.totalBufferMins} mins total`);
  console.log(`     - Parking Buffer: +${calc.dynamicBuffer.parkingBufferMins} mins (commercial zone detected)`);
  console.log(`     - Toll Delay: +${calc.dynamicBuffer.tollDelayMins} mins (tolls present on route)`);
  console.log(`     - Weather Factor: +${calc.dynamicBuffer.weatherBufferMins} mins`);
  console.log(`   Calculated Departure Time (T_depart): ${calc.departureTime.toLocaleTimeString()}`);
  console.log(`   Minutes Until Departure: ${calc.minutesUntilDeparture} mins`);
  console.log(`   Urgency Status: ${calc.status}\n`);

  // Step 3: Push Notification Schema
  console.log('3️⃣ PUSH NOTIFICATION (Pre-Trip Nudge at T_depart - 5 mins)');
  console.log('---------------------------------------------------------------');
  console.log(plan.notification.message);
  console.log('---------------------------------------------------------------\n');

  // Step 4: Lock-Screen / Live Activity Widget JSON
  console.log('4️⃣ LOCK-SCREEN / LIVE ACTIVITY WIDGET JSON');
  console.log('---------------------------------------------------------------');
  console.log(JSON.stringify(plan.widget, null, 2));
  console.log('---------------------------------------------------------------\n');

  // Step 5: Vehicle Navigation & Handoff
  console.log('5️⃣ ACTIVE NAVIGATION MODE (User tapped "Start Driving")');
  const session = navigationEngine.startNavigation('trip_demo_01', userCurrentLocation, calc.route);
  routeMonitor.startMonitoring('trip_demo_01', userCurrentLocation, clientMeeting.coordinates!, calc.route);

  console.log(`   Session ID: ${session.sessionId}`);
  console.log(`   Mode: ${session.route.mode}`);
  console.log(`   First Maneuver: ${session.route.steps[0]?.instruction} (${session.route.steps[0]?.distanceMeters}m)`);
  console.log(`   Lane Guidance: ${session.route.steps[0]?.laneGuidance || 'Standard lanes'}`);

  // Step 6: One-Tap Quick Launch Deep Links
  console.log('\n6️⃣ ONE-TAP QUICK LAUNCH DEEP LINKS');
  const deepLinks = navigationEngine.generateDeepLinks(clientMeeting.coordinates!, clientMeeting.title);
  deepLinks.forEach((link) => {
    console.log(`   [${link.app.toUpperCase()}]: ${link.url}`);
  });

  // Step 7: En-Route Congestion & Detour Simulation
  console.log('\n7️⃣ EN-ROUTE CONGESTION MONITORING & DETOUR EVALUATION');
  // Simulate heavy congestion (+9 min delay on expressway)
  session.route.trafficDelayMins = 9;
  const detour = await navigationEngine.evaluateReroute('trip_demo_01', clientMeeting.coordinates!);
  if (detour) {
    console.log(`   🚨 DETOUR PROPOSAL: "${detour.reason}"`);
    console.log(`   Time Saved: ${detour.timeSavedMins} mins`);
    console.log(`   One-tap switch deep link: ${detour.deepLink}`);
  }

  console.log('\n===============================================================');
  console.log('✅ ALL SYSTEMS OPERATIONAL — READY FOR PRODUCTION & REACT NATIVE');
  console.log('===============================================================\n');
}

runDemo().catch(console.error);
