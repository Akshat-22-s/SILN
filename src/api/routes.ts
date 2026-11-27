import { Router } from 'express';
import { tripController } from './controllers/trip.controller';
import { navigationController } from './controllers/navigation.controller';

/**
 * Registers all API route definitions for SILN.
 */
export function createRouter(): Router {
  const router = Router();

  // ─── Health Check ───────────────────────────────────────
  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'siln-backend',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  // ─── Trip & Departure Planning Routes ───────────────────
  router.post('/trips/plan', tripController.planTrip);
  router.post('/trips', tripController.createCustomTrip);
  router.get('/trips/upcoming', tripController.getUpcomingEvents);
  router.get('/trips', tripController.listTrips);
  router.get('/trips/:id', tripController.getTrip);
  router.get('/trips/:id/widget', tripController.getLiveActivityWidget);
  router.post('/trips/:id/refresh', tripController.refreshTrip);
  router.patch('/trips/:id/status', tripController.updateStatus);

  // ─── Vehicle Navigation & Guidance Routes ───────────────
  router.post('/navigation/start', navigationController.startNavigation);
  router.post('/navigation/:tripId/update', navigationController.updateLocation);
  router.get('/navigation/:tripId', navigationController.getSession);
  router.get('/navigation/:tripId/deeplinks', navigationController.getDeepLinks);
  router.post('/navigation/:tripId/reroute/evaluate', navigationController.evaluateReroute);
  router.post('/navigation/:tripId/reroute/accept', navigationController.acceptReroute);
  router.delete('/navigation/:tripId', navigationController.endNavigation);

  // ─── Lock-Screen / Live Activity Widget Direct Route ────
  router.get('/widget/live-activity/:id', tripController.getLiveActivityWidget);

  return router;
}
