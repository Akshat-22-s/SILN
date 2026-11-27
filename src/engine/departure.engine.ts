import { locationTool } from '../tools/location.tool';
import { weatherTool } from '../tools/weather.tool';
import {
  CalendarEvent,
  DepartureCalculation,
  DepartureNotification,
  DepartureStatus,
  DynamicBuffer,
  GeoCoordinates,
  LiveActivityWidget,
  RouteInfo,
  TravelMode,
  TripPlanResponse,
  WeatherInfo,
} from '../types';
import { formatTime, subtractMinutes } from '../utils/time.utils';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

/**
 * DepartureEngine: Core brain of "Should I Leave Now?".
 * Implements the mathematical departure formula:
 * T_arrive = T_event - 5 mins (standard venue buffer)
 * T_depart = T_arrive - D_transit - B_dynamic
 *
 * where B_dynamic = B_parking + B_toll + B_weather
 */
export class DepartureEngine {
  private readonly STANDARD_VENUE_BUFFER_MINS = 5;

  /**
   * Calculates the exact departure plan for a calendar event or destination.
   */
  async planDeparture(
    event: CalendarEvent,
    origin: GeoCoordinates | string = { lat: 28.6139, lng: 77.2090 }, // Default user location
    mode: TravelMode = 'driving',
    now: Date = new Date(),
  ): Promise<TripPlanResponse> {
    const destination = event.coordinates || event.address || event.location || 'Destination';

    // 1. Target Arrival Time: T_arrive = T_event - 5 mins
    const eventStartTime = new Date(event.startTime);
    const targetArrivalTime = subtractMinutes(eventStartTime, this.STANDARD_VENUE_BUFFER_MINS);

    // 2. Multi-modal Routes & Transit Duration (D_transit)
    const routes = await locationTool.getRoutes(origin, destination, mode, now);
    const route = routes[0];
    const transitDuration = route.totalDurationMins;

    // 3. Weather Impact & Buffer
    const targetCoords: GeoCoordinates = event.coordinates || (await locationTool.geocode(String(destination))).coordinates;
    const weather = await weatherTool.getWeather(targetCoords);

    // 4. Calculate Dynamic Buffers (B_dynamic)
    const dynamicBuffer = await this.calculateDynamicBuffer(route, weather, destination, mode);

    // 5. Calculate Exact Departure Time (T_depart)
    // T_depart = T_arrive - D_transit - B_dynamic
    const totalLeadMinutes = transitDuration + dynamicBuffer.totalBufferMins;
    const departureTime = subtractMinutes(targetArrivalTime, totalLeadMinutes);

    // 6. Real-time Status Evaluation
    const minutesUntilDeparture = Math.round((departureTime.getTime() - now.getTime()) / 60000);
    const minutesUntilTargetArrival = Math.round((targetArrivalTime.getTime() - now.getTime()) / 60000);

    const status = this.determineDepartureStatus(
      minutesUntilDeparture,
      minutesUntilTargetArrival,
      transitDuration + dynamicBuffer.totalBufferMins,
    );

    const calculation: DepartureCalculation = {
      event,
      targetArrivalTime,
      transitDuration,
      dynamicBuffer,
      departureTime,
      status,
      minutesUntilDeparture,
      route,
      routes,
      weather,
    };

    // 7. Generate Pre-Trip Push Notification
    const notification = this.generateDepartureNotification(calculation);

    // 8. Generate Live Activity / Lock Screen Widget JSON
    const widget = this.generateLiveActivityWidget(calculation);

    return {
      calculation,
      notification,
      widget,
      alternativeRoutes: routes,
    };
  }

  /**
   * Computes the dynamic buffer B_dynamic:
   * - Parking Hunt Buffer (+5 to +10 mins if dense commercial zone)
   * - Toll delay (+2 to +5 mins if route contains cash/congested tolls)
   * - Weather delay (+5 to +15 mins if rain, low visibility, wet roads)
   */
  private async calculateDynamicBuffer(
    route: RouteInfo,
    weather: WeatherInfo,
    destination: GeoCoordinates | string,
    mode: TravelMode,
  ): Promise<DynamicBuffer> {
    let parkingBufferMins = 0;
    let tollDelayMins = 0;

    if (mode === 'driving') {
      // Parking hunt buffer: +5 to +10 mins in dense commercial zone
      const isDense = await locationTool.isDenseCommercialZone(destination);
      parkingBufferMins = isDense ? 8 : 5;

      // Toll delay: +2 to +5 mins if toll plazas are present on the route
      if (route.tollsPresent) {
        tollDelayMins = route.trafficCondition === 'heavy' || route.trafficCondition === 'severe' ? 5 : 3;
      }
    } else if (mode === 'metro') {
      // Metro riders do not encounter car parking or highway tolls
      parkingBufferMins = 0;
      tollDelayMins = 0;
    }

    const weatherBufferMins = weather.weatherBufferMins;
    const totalBufferMins = parkingBufferMins + tollDelayMins + weatherBufferMins;

    return {
      parkingBufferMins,
      tollDelayMins,
      weatherBufferMins,
      totalBufferMins,
    };
  }

  /**
   * Evaluates departure urgency status.
   */
  private determineDepartureStatus(
    minutesUntilDeparture: number,
    minutesUntilTargetArrival: number,
    requiredTravelAndBufferMins: number,
  ): DepartureStatus {
    if (minutesUntilTargetArrival < requiredTravelAndBufferMins * 0.75) {
      return 'LATE';
    }
    if (minutesUntilDeparture <= 0) {
      return 'LEAVE_NOW';
    }
    if (minutesUntilDeparture <= 15) {
      return 'LEAVE_SOON';
    }
    return 'PLENTY_OF_TIME';
  }

  /**
   * Generates formatted DepartureNotification adhering strictly to the spec.
   */
  private generateDepartureNotification(calc: DepartureCalculation): DepartureNotification {
    const eventTitle = calc.event.title;
    const mins = Math.max(0, calc.minutesUntilDeparture);
    const targetArrivalFormatted = formatTime(calc.targetArrivalTime);
    const trafficCapitalized = calc.route.trafficCondition.charAt(0).toUpperCase() + calc.route.trafficCondition.slice(1);
    const dest = calc.event.coordinates || { lat: 28.6139, lng: 77.2090 };
    const deepLink = `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}&travelmode=driving`;

    const message = [
      `🚨 Leave in ${mins} mins to reach "${eventTitle}" by ${targetArrivalFormatted}.`,
      `🚗 Driving Route: ${calc.route.summary} | Traffic Condition: ${trafficCapitalized}`,
      `📍 Parking Buffer: +${calc.dynamicBuffer.parkingBufferMins} mins included`,
      `🔘 Tap to launch navigation`,
    ].join('\n');

    return {
      eventTitle,
      minutesUntilDeparture: mins,
      targetArrivalTime: targetArrivalFormatted,
      routeSummary: calc.route.summary,
      trafficCondition: calc.route.trafficCondition,
      parkingBufferIncluded: calc.dynamicBuffer.parkingBufferMins > 0,
      navigationDeepLink: deepLink,
      message,
    };
  }

  /**
   * Generates Lock-Screen / Live Activity Widget JSON adhering strictly to the spec.
   */
  private generateLiveActivityWidget(calc: DepartureCalculation): LiveActivityWidget {
    const dest = calc.event.coordinates || { lat: 28.6139, lng: 77.2090 };
    const deepLink = `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}&travelmode=driving`;
    const firstStep = calc.route.steps[0];
    const firstManeuver = firstStep ? `${firstStep.instruction} in ${firstStep.distanceMeters}m` : 'Head to route';

    return {
      event_info: {
        title: calc.event.title,
        event_time: this.format24HourTime(calc.event.startTime),
        target_arrival: this.format24HourTime(calc.targetArrivalTime),
      },
      departure_monitor: {
        status: calc.status,
        minutes_until_departure: Math.max(0, calc.minutesUntilDeparture),
        departure_time: this.format24HourTime(calc.departureTime),
        mode: calc.route.mode,
      },
      vehicle_navigation: {
        recommended_route: calc.route.summary,
        estimated_drive_time_mins: calc.route.totalDurationMins,
        traffic_delay_mins: calc.route.trafficDelayMins,
        tolls_present: calc.route.tollsPresent,
        parking_buffer_mins: calc.dynamicBuffer.parkingBufferMins,
        navigation_action: {
          deep_link: deepLink,
          first_maneuver: firstManeuver,
        },
      },
    };
  }

  private format24HourTime(date: Date): string {
    const d = new Date(date);
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
}

export const departureEngine = new DepartureEngine();
