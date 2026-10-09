import express from 'express';
import cors from 'cors';
import { createRouter } from '../api/routes';
import { Server } from 'http';
import axios from 'axios';

import { pollingScheduler } from '../scheduler/polling.scheduler';

describe('SILN End-to-End API Integration', () => {
  let app: express.Express;
  let server: Server;
  let baseUrl: string;

  beforeAll((done) => {
    app = express();
    app.use(cors());
    app.use(express.json());
    app.use('/api', createRouter());

    server = app.listen(0, () => {
      const address = server.address();
      if (typeof address === 'object' && address !== null) {
        baseUrl = `http://localhost:${address.port}/api`;
        done();
      }
    });
  });

  afterAll((done) => {
    pollingScheduler.stopAll();
    server.close(done);
  });

  it('GET /api/health returns service health status', async () => {
    const res = await axios.get(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    expect(res.data.status).toBe('ok');
    expect(res.data.service).toBe('siln-backend');
  });

  it('GET /api/trips/upcoming fetches physical events with pre-calculated departure plans', async () => {
    const res = await axios.get(`${baseUrl}/trips/upcoming`);
    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(res.data.data.physicalTrips.length).toBeGreaterThan(0);
  });

  it('POST /api/trips/plan calculates departure and generates push notification & widget', async () => {
    const targetArrival = new Date(Date.now() + 60 * 60000).toISOString();
    const res = await axios.post(`${baseUrl}/trips/plan`, {
      destinationAddress: 'DLF Cyber City, Tower B, Gurugram',
      mode: 'driving',
      arriveBy: targetArrival,
    });

    expect(res.status).toBe(201);
    expect(res.data.success).toBe(true);

    const tripData = res.data.data;
    expect(tripData.tripId).toBeDefined();

    // Check calculation
    const calc = tripData.calculation;
    expect(calc.targetArrivalTime).toBeDefined();
    expect(calc.departureTime).toBeDefined();
    expect(calc.dynamicBuffer.totalBufferMins).toBeGreaterThan(0);

    // Check notification schema
    const notif = tripData.notification;
    expect(notif.eventTitle).toBe('DLF Cyber City, Tower B, Gurugram');
    expect(notif.message).toContain('🚨 Leave in');
    expect(notif.navigationDeepLink).toContain('google.com/maps');

    // Check widget JSON schema matching specification
    const widget = tripData.widget;
    expect(widget.event_info).toBeDefined();
    expect(widget.event_info.title).toBe('DLF Cyber City, Tower B, Gurugram');
    expect(widget.departure_monitor).toBeDefined();
    expect(widget.departure_monitor.status).toBeDefined();
    expect(widget.vehicle_navigation).toBeDefined();
    expect(widget.vehicle_navigation.recommended_route).toBeDefined();
    expect(widget.vehicle_navigation.navigation_action.deep_link).toBeDefined();
  });

  it('POST /api/navigation/start initiates turn-by-turn guidance and 60-second monitoring', async () => {
    // 1. Plan a trip
    const planRes = await axios.post(`${baseUrl}/trips/plan`, {
      destinationAddress: 'Cyber City, Gurugram',
      mode: 'driving',
    });
    const tripId = planRes.data.data.tripId;

    // 2. Start navigation
    const navRes = await axios.post(`${baseUrl}/navigation/start`, {
      routeId: tripId,
      currentLocation: { lat: 28.6139, lng: 77.2090 },
    });

    expect(navRes.status).toBe(201);
    expect(navRes.data.data.status).toBe('navigating');
    expect(navRes.data.data.currentStepIndex).toBe(0);

    // 3. Request deep links
    const deepLinkRes = await axios.get(`${baseUrl}/navigation/${tripId}/deeplinks`);
    expect(deepLinkRes.status).toBe(200);
    expect(deepLinkRes.data.data.length).toBe(3); // Google Maps, Apple Maps, Waze
  });
});
