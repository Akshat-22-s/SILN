import {
  DepartureNotification,
  LiveActivityWidget,
  NotificationType,
  PushNotification,
} from '../types';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

/**
 * NotificationAndWidgetTool:
 * Manages high-priority push notifications, scheduled countdown alerts,
 * and lock-screen / Live Activity widget synchronization.
 */
export class NotificationTool {
  private notifications: Map<string, PushNotification> = new Map();
  private activeWidgets: Map<string, LiveActivityWidget> = new Map();

  /**
   * Dispatches or queues a push notification.
   */
  async send(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ): Promise<PushNotification> {
    const id = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const notification: PushNotification = {
      id,
      userId,
      type,
      title,
      body,
      data,
      sentAt: new Date(),
      delivered: true,
    };

    this.notifications.set(id, notification);

    logger.info('🔔 [PUSH NOTIFICATION DISPATCHED]', {
      id,
      userId,
      type,
      title,
      body,
    });

    return notification;
  }

  /**
   * Dispatches the official SILN Departure Nudge notification.
   */
  async sendDepartureNudge(userId: string, nudge: DepartureNotification): Promise<PushNotification> {
    const title = `🚨 Leave in ${nudge.minutesUntilDeparture} mins for ${nudge.eventTitle}`;
    const body = nudge.message;

    return this.send(userId, 'departure_nudge', title, body, {
      eventTitle: nudge.eventTitle,
      minutesUntilDeparture: nudge.minutesUntilDeparture,
      targetArrivalTime: nudge.targetArrivalTime,
      routeSummary: nudge.routeSummary,
      trafficCondition: nudge.trafficCondition,
      parkingBufferIncluded: nudge.parkingBufferIncluded,
      navigationDeepLink: nudge.navigationDeepLink,
    });
  }

  /**
   * Synchronizes Live Activity / Lock Screen widget state.
   */
  syncLiveActivityWidget(tripId: string, widget: LiveActivityWidget): void {
    this.activeWidgets.set(tripId, widget);
    logger.info(`📱 [WIDGET SYNC] Trip ${tripId}: Status=${widget.departure_monitor.status}, Leave in=${widget.departure_monitor.minutes_until_departure}m`);
  }

  /**
   * Retrieves the current Live Activity widget state for a trip.
   */
  getLiveActivityWidget(tripId: string): LiveActivityWidget | null {
    return this.activeWidgets.get(tripId) || null;
  }

  /**
   * Returns all pending or recent notifications for a user.
   */
  getUserNotifications(userId: string): PushNotification[] {
    return Array.from(this.notifications.values()).filter((n) => n.userId === userId);
  }

  /**
   * Clears widget state when a trip completes.
   */
  clearWidget(tripId: string): boolean {
    return this.activeWidgets.delete(tripId);
  }
}

export const notificationTool = new NotificationTool();
