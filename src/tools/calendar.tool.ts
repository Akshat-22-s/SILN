import { google, calendar_v3 } from 'googleapis';
import { config } from '../config';
import { CalendarEvent, GeoCoordinates, OAuthTokens } from '../types';
import { locationTool } from './location.tool';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

/**
 * CalendarTool: Fetches upcoming events, start times, venues, and addresses.
 * Filters physical destinations vs virtual meetings.
 */
export class CalendarTool {
  private oauth2Client;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      config.googleCalendarClientId,
      config.googleCalendarClientSecret,
      config.googleCalendarRedirectUri,
    );
  }

  /**
   * Generates the OAuth2 consent URL for user authorization.
   */
  getAuthUrl(): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar.readonly'],
    });
  }

  /**
   * Exchanges an authorization code for OAuth2 tokens.
   */
  async exchangeCode(code: string): Promise<OAuthTokens> {
    const { tokens } = await this.oauth2Client.getToken(code);
    return {
      accessToken: tokens.access_token || '',
      refreshToken: tokens.refresh_token || '',
      expiresAt: new Date(tokens.expiry_date || Date.now() + 3600000),
    };
  }

  /**
   * Sets credentials on the OAuth2 client.
   */
  setCredentials(tokens: OAuthTokens): void {
    this.oauth2Client.setCredentials({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
    });
  }

  /**
   * Fetches upcoming calendar events, optionally resolving geocoordinates.
   */
  async getUpcomingEvents(
    tokens?: OAuthTokens,
    maxResults: number = 5,
    timeMin?: Date,
  ): Promise<CalendarEvent[]> {
    if (!tokens || !tokens.accessToken || !config.googleCalendarClientId) {
      logger.info('Google Calendar credentials not provided — returning simulated upcoming events');
      return this.getSimulatedEvents(timeMin);
    }

    try {
      this.setCredentials(tokens);
      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      const response = await calendar.events.list({
        calendarId: 'primary',
        timeMin: (timeMin || new Date()).toISOString(),
        maxResults,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const items = response.data.items || [];
      const mappedEvents: CalendarEvent[] = [];

      for (const item of items) {
        const isPhys = this.isPhysicalLocation(item.location, item.hangoutLink);
        let coords: GeoCoordinates | undefined = undefined;

        if (isPhys && item.location) {
          try {
            const geo = await locationTool.geocode(item.location);
            coords = geo.coordinates;
          } catch {
            // Coordinate resolution failure is non-fatal
          }
        }

        mappedEvents.push({
          id: item.id || `evt_${Date.now()}`,
          title: item.summary || '(Untitled Event)',
          startTime: new Date(item.start?.dateTime || item.start?.date || Date.now()),
          endTime: new Date(item.end?.dateTime || item.end?.date || Date.now() + 3600000),
          location: item.location || undefined,
          address: item.location || undefined,
          coordinates: coords,
          isPhysical: isPhys,
        });
      }

      return mappedEvents;
    } catch (error) {
      logger.warn('Google Calendar API fetch failed, falling back to simulated events', { error });
      return this.getSimulatedEvents(timeMin);
    }
  }

  /**
   * Determines if an event location specifies a physical venue rather than a virtual call.
   */
  private isPhysicalLocation(location?: string | null, hangoutLink?: string | null): boolean {
    if (!location) return false;
    const lower = location.toLowerCase();
    if (lower.includes('zoom.us') || lower.includes('meet.google') || lower.includes('teams.microsoft')) {
      return false;
    }
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      return false;
    }
    return location.trim().length > 0;
  }

  /**
   * Generates realistic simulated calendar events for testing and demo.
   */
  private getSimulatedEvents(timeMin?: Date): CalendarEvent[] {
    const baseTime = timeMin || new Date();
    // Event in ~45 minutes
    const start1 = new Date(baseTime.getTime() + 45 * 60000);
    const end1 = new Date(start1.getTime() + 60 * 60000);

    // Event in ~3 hours
    const start2 = new Date(baseTime.getTime() + 180 * 60000);
    const end2 = new Date(start2.getTime() + 90 * 60000);

    return [
      {
        id: 'evt_client_meeting_01',
        title: 'Client Strategy Meeting',
        startTime: start1,
        endTime: end1,
        location: 'DLF Cyber City, Tower B, Gurugram',
        address: 'DLF Cyber City, Phase 2, Sector 24, Gurugram, Haryana 122002',
        coordinates: { lat: 28.4950, lng: 77.0895 },
        isPhysical: true,
      },
      {
        id: 'evt_project_review_02',
        title: 'Project Architecture Review',
        startTime: start2,
        endTime: end2,
        location: 'Sector 62 Tech Park, Noida',
        address: 'Sector 62, Noida, Uttar Pradesh 201309',
        coordinates: { lat: 28.6280, lng: 77.3649 },
        isPhysical: true,
      },
      {
        id: 'evt_virtual_sync_03',
        title: 'Daily Team Standup',
        startTime: new Date(baseTime.getTime() + 120 * 60000),
        endTime: new Date(baseTime.getTime() + 150 * 60000),
        location: 'https://meet.google.com/abc-defg-hij',
        isPhysical: false,
      },
    ];
  }
}

export const calendarTool = new CalendarTool();
