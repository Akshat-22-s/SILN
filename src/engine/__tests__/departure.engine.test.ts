import { departureEngine } from '../departure.engine';
import { CalendarEvent } from '../../types';

describe('DepartureEngine - Operating Logic & Formula', () => {
  const baseEventTime = new Date('2026-10-10T14:00:00.000Z');

  const mockPhysicalEvent: CalendarEvent = {
    id: 'evt_client_meeting',
    title: 'Client Meeting',
    startTime: baseEventTime,
    endTime: new Date('2026-10-10T15:00:00.000Z'),
    location: 'DLF Cyber City, Tower B, Gurugram',
    address: 'DLF Cyber City, Phase 2, Sector 24, Gurugram',
    coordinates: { lat: 28.4950, lng: 77.0895 },
    isPhysical: true,
  };

  it('should calculate T_arrive = T_event - 5 mins', async () => {
    const fixedNow = new Date('2026-10-10T12:00:00.000Z');
    const result = await departureEngine.planDeparture(
      mockPhysicalEvent,
      { lat: 28.6139, lng: 77.2090 },
      'driving',
      fixedNow,
    );

    const expectedArrive = new Date('2026-10-10T13:55:00.000Z');
    expect(result.calculation.targetArrivalTime.toISOString()).toBe(expectedArrive.toISOString());
  });

  it('should satisfy the departure formula: T_depart = T_arrive - D_transit - B_dynamic', async () => {
    const fixedNow = new Date('2026-10-10T12:00:00.000Z');
    const result = await departureEngine.planDeparture(
      mockPhysicalEvent,
      { lat: 28.6139, lng: 77.2090 },
      'driving',
      fixedNow,
    );

    const { targetArrivalTime, transitDuration, dynamicBuffer, departureTime } = result.calculation;

    const totalSubtractedMins = transitDuration + dynamicBuffer.totalBufferMins;
    const computedDepartMs = targetArrivalTime.getTime() - totalSubtractedMins * 60000;

    expect(departureTime.getTime()).toBe(computedDepartMs);
    expect(dynamicBuffer.totalBufferMins).toBe(
      dynamicBuffer.parkingBufferMins + dynamicBuffer.tollDelayMins + dynamicBuffer.weatherBufferMins,
    );
  });

  it('should include parking buffer (+5 to +10 mins) for dense commercial destinations', async () => {
    const fixedNow = new Date('2026-10-10T12:00:00.000Z');
    const result = await departureEngine.planDeparture(
      mockPhysicalEvent, // DLF Cyber City (dense commercial)
      { lat: 28.6139, lng: 77.2090 },
      'driving',
      fixedNow,
    );

    expect(result.calculation.dynamicBuffer.parkingBufferMins).toBeGreaterThanOrEqual(5);
    expect(result.calculation.dynamicBuffer.parkingBufferMins).toBeLessThanOrEqual(10);
  });

  it('should produce valid push notification message adhering to spec', async () => {
    const fixedNow = new Date('2026-10-10T13:00:00.000Z');
    const result = await departureEngine.planDeparture(
      mockPhysicalEvent,
      { lat: 28.6139, lng: 77.2090 },
      'driving',
      fixedNow,
    );

    const notif = result.notification;
    expect(notif.eventTitle).toBe('Client Meeting');
    expect(notif.message).toContain('🚨 Leave in');
    expect(notif.message).toContain('🚗 Driving Route:');
    expect(notif.message).toContain('📍 Parking Buffer:');
    expect(notif.navigationDeepLink).toContain('google.com/maps');
  });

  it('should produce valid Live Activity / Lock Screen widget JSON adhering to schema', async () => {
    const fixedNow = new Date('2026-10-10T13:00:00.000Z');
    const result = await departureEngine.planDeparture(
      mockPhysicalEvent,
      { lat: 28.6139, lng: 77.2090 },
      'driving',
      fixedNow,
    );

    const widget = result.widget;
    expect(widget).toHaveProperty('event_info');
    expect(widget.event_info).toHaveProperty('title', 'Client Meeting');
    expect(widget.event_info).toHaveProperty('event_time');
    expect(widget.event_info).toHaveProperty('target_arrival');

    expect(widget).toHaveProperty('departure_monitor');
    expect(widget.departure_monitor).toHaveProperty('status');
    expect(widget.departure_monitor).toHaveProperty('minutes_until_departure');
    expect(widget.departure_monitor).toHaveProperty('departure_time');
    expect(widget.departure_monitor).toHaveProperty('mode', 'driving');

    expect(widget).toHaveProperty('vehicle_navigation');
    expect(widget.vehicle_navigation).toHaveProperty('recommended_route');
    expect(widget.vehicle_navigation).toHaveProperty('estimated_drive_time_mins');
    expect(widget.vehicle_navigation).toHaveProperty('traffic_delay_mins');
    expect(widget.vehicle_navigation).toHaveProperty('tolls_present');
    expect(widget.vehicle_navigation).toHaveProperty('parking_buffer_mins');
    expect(widget.vehicle_navigation.navigation_action).toHaveProperty('deep_link');
    expect(widget.vehicle_navigation.navigation_action).toHaveProperty('first_maneuver');
  });
});
