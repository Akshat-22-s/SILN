import express from 'express';
import cors from 'cors';
import path from 'path';
import { config } from './config';
import { createRouter } from './api/routes';
import { pollingScheduler } from './scheduler/polling.scheduler';
import winston from 'winston';

// ─── Logger Setup ─────────────────────────────────────────────
const logger = winston.createLogger({
  level: config.logLevel,
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level}: ${message}`;
    }),
  ),
  transports: [new winston.transports.Console()],
});

// ─── Express App ──────────────────────────────────────────────
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/assets', express.static(path.join(__dirname, '../assets')));

// Request logging middleware
app.use((req, _res, next) => {
  logger.debug(`${req.method} ${req.path}`);
  next();
});

// ─── Interactive SILN Mobile Web Simulator ────────────────────
app.get('/', (_req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SILN - Should I Leave Now?</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #05080c;
      color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .header-bar {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .logo-badge {
      font-size: 26px;
    }
    .header-title {
      font-size: 20px;
      font-weight: 900;
      color: #00e5ff;
      letter-spacing: 0.5px;
    }
    .header-sub {
      font-size: 12px;
      color: #8b949e;
    }

    /* Mobile Phone Shell */
    .phone-frame {
      width: 390px;
      height: 800px;
      background: #090d12;
      border-radius: 46px;
      border: 4px solid #21262d;
      box-shadow: 0 0 60px rgba(0, 229, 255, 0.15), 0 25px 50px -12px rgba(0, 0, 0, 0.9);
      display: flex;
      flex-direction: column;
      position: relative;
      overflow: hidden;
    }

    /* Dynamic Island */
    .island-pill {
      width: 120px;
      height: 28px;
      background: #000;
      border-radius: 14px;
      align-self: center;
      margin-top: 10px;
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 10px;
    }
    .island-dot {
      width: 8px;
      height: 8px;
      border-radius: 4px;
      background: #00e5ff;
    }
    .island-cam {
      width: 10px;
      height: 10px;
      border-radius: 5px;
      background: #111;
    }

    /* Content Area */
    .screen-content {
      flex: 1;
      position: relative;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
    }

    /* Nudge Banner */
    .nudge-banner {
      background: rgba(255, 140, 0, 0.15);
      border: 1.5px solid #ff8c00;
      border-radius: 18px;
      margin: 12px 16px 8px 16px;
      padding: 12px 14px;
      text-align: center;
      box-shadow: 0 0 20px rgba(255, 140, 0, 0.25);
      animation: pulse 2.5s infinite;
      cursor: pointer;
    }
    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 15px rgba(255, 140, 0, 0.2); }
      50% { box-shadow: 0 0 25px rgba(255, 140, 0, 0.45); }
    }
    .nudge-tag {
      color: #ff9e00;
      font-weight: 800;
      font-size: 16px;
      letter-spacing: 0.5px;
    }
    .nudge-event {
      font-size: 13px;
      color: #fff;
      font-weight: 600;
      margin-top: 2px;
    }
    .nudge-target {
      font-size: 11px;
      color: #a0aec0;
      margin-top: 1px;
    }

    /* Map Canvas */
    .map-canvas {
      flex: 1;
      min-height: 380px;
      background: #0c1017;
      position: relative;
      overflow: hidden;
    }
    .map-grid-h {
      position: absolute;
      top: 45%;
      left: 0;
      right: 0;
      height: 14px;
      background: #161e2b;
    }
    .map-grid-v {
      position: absolute;
      left: 45%;
      top: 0;
      bottom: 0;
      width: 14px;
      background: #161e2b;
    }
    .traffic-red {
      position: absolute;
      top: 44%;
      left: 45%;
      width: 110px;
      height: 16px;
      background: rgba(255, 68, 68, 0.8);
      border-radius: 8px;
      box-shadow: 0 0 16px #ff4444;
    }
    .traffic-orange {
      position: absolute;
      top: 44%;
      left: 72%;
      width: 80px;
      height: 16px;
      background: rgba(255, 183, 3, 0.8);
      border-radius: 8px;
    }
    .route-line {
      position: absolute;
      bottom: 120px;
      left: 45%;
      width: 8px;
      height: 180px;
      background: #00e5ff;
      box-shadow: 0 0 16px #00e5ff;
      border-radius: 4px;
    }
    .gps-dot {
      position: absolute;
      bottom: 125px;
      left: 45%;
      transform: translateX(-50%);
      width: 24px;
      height: 24px;
      background: rgba(0, 229, 255, 0.3);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .gps-inner {
      width: 12px;
      height: 12px;
      background: #00e5ff;
      border: 2.5px solid #fff;
      border-radius: 6px;
    }

    /* Detour Alert */
    .detour-alert {
      position: absolute;
      top: 14px;
      left: 14px;
      right: 14px;
      background: #1c2128;
      border: 1.5px solid #ffb703;
      border-radius: 14px;
      padding: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.8);
      z-index: 10;
    }
    .detour-title {
      color: #ffb703;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .detour-desc {
      color: #c9d1d9;
      font-size: 11px;
      margin-top: 3px;
      line-height: 1.4;
    }
    .detour-action-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 8px;
    }
    .time-saved {
      background: rgba(46, 160, 67, 0.2);
      border: 1px solid #2ea043;
      color: #3fb950;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
    }
    .switch-btn {
      background: #ffb703;
      color: #000;
      font-size: 11px;
      font-weight: 800;
      border: none;
      padding: 5px 12px;
      border-radius: 8px;
      cursor: pointer;
    }

    /* Bottom HUD Sheet */
    .hud-card {
      background: #161b22;
      border-top-left-radius: 24px;
      border-top-right-radius: 24px;
      padding: 16px;
      border-top: 1px solid #30363d;
      box-shadow: 0 -8px 24px rgba(0,0,0,0.7);
    }
    .hud-handle {
      width: 36px;
      height: 4px;
      background: #30363d;
      border-radius: 2px;
      margin: 0 auto 12px auto;
    }
    .maneuver-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 10px;
    }
    .maneuver-icon {
      width: 42px;
      height: 42px;
      background: rgba(0, 229, 255, 0.12);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      color: #00e5ff;
    }
    .maneuver-info { flex: 1; }
    .maneuver-text { font-size: 15px; font-weight: 700; color: #fff; }
    .maneuver-dist { font-size: 11px; color: #8b949e; margin-top: 2px; }
    .lane-box {
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 8px;
      padding: 4px 8px;
      text-align: center;
      font-size: 10px;
      color: #00e5ff;
      font-weight: 800;
    }
    .time-dist-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 8px;
    }
    .time-val { font-size: 24px; font-weight: 800; color: #2ea043; }
    .dist-val { font-size: 14px; font-weight: 600; color: #8b949e; }
    .via-text { font-size: 12px; color: #c9d1d9; margin-bottom: 12px; }
    
    .pill-row {
      display: flex;
      gap: 8px;
      margin-bottom: 14px;
    }
    .pill {
      background: rgba(0, 229, 255, 0.1);
      border: 1px solid rgba(0, 229, 255, 0.3);
      border-radius: 10px;
      padding: 4px 10px;
      font-size: 11px;
      color: #00e5ff;
      font-weight: 600;
    }
    .pill-toll {
      background: #ffb703;
      color: #000;
      font-weight: 800;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11px;
    }

    .cta-row {
      display: flex;
      gap: 8px;
    }
    .nav-btn {
      flex: 1;
      height: 44px;
      background: #00e5ff;
      color: #0c0f14;
      font-weight: 800;
      font-size: 14px;
      border: none;
      border-radius: 12px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .handoff-icon-btn {
      width: 44px;
      height: 44px;
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      text-decoration: none;
      color: #fff;
      cursor: pointer;
    }

    /* Bottom Tab Bar */
    .tab-bar {
      height: 60px;
      background: #0d1117;
      border-top: 1px solid #21262d;
      display: flex;
      align-items: center;
      justify-content: space-around;
      padding: 0 8px;
      z-index: 50;
    }
    .tab-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      color: #8b949e;
      text-decoration: none;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
      padding: 6px 0;
      border-radius: 8px;
    }
    .tab-item.active {
      color: #00e5ff;
      background: rgba(0, 229, 255, 0.08);
    }
    .tab-icon { font-size: 18px; }

    /* Other Tab Screens */
    .metro-view, .trips-view, .weather-view, .widget-view {
      display: none;
      padding: 16px;
    }
    .card-dark {
      background: #161b22;
      border-radius: 18px;
      border: 1px solid #30363d;
      padding: 16px;
      margin-bottom: 12px;
    }
  </style>
</head>
<body>
  <div class="header-bar">
    <div class="logo-badge">🧭</div>
    <div>
      <div class="header-title">Should I Leave Now? (SILN)</div>
      <div class="header-sub">Live Interactive Mobile Simulator • Connected to Port 3000</div>
    </div>
  </div>

  <div class="phone-frame">
    <!-- Dynamic Island -->
    <div class="island-pill">
      <div class="island-dot"></div>
      <div class="island-cam"></div>
    </div>

    <!-- Content Area -->
    <div class="screen-content">
      <!-- Top Departure Nudge Banner -->
      <div class="nudge-banner" id="nudge-banner">
        <div class="nudge-tag">🚨 LEAVE IN 7 MINS</div>
        <div class="nudge-event">Client Meeting at 2:00 PM</div>
        <div class="nudge-target">Target Arrival: 1:55 PM (5m buffer)</div>
      </div>

      <!-- VIEW 1: DRIVING HUD -->
      <div id="view-driving" style="display: flex; flex-direction: column; flex: 1;">
        <div class="map-canvas">
          <div class="map-grid-h"></div>
          <div class="map-grid-v"></div>
          <div class="traffic-red"></div>
          <div class="traffic-orange"></div>
          <div class="route-line"></div>
          <div class="gps-dot"><div class="gps-inner"></div></div>

          <!-- Floating Detour Alert -->
          <div class="detour-alert" id="detour-box">
            <div class="detour-title">⚠️ Accident ahead (+8 min delay)</div>
            <div class="detour-desc">Detour via Service Lane saves 6 minutes. Tap to switch.</div>
            <div class="detour-action-row">
              <span class="time-saved">Saves 6 min</span>
              <button class="switch-btn" onclick="applyDetour()">Switch Route</button>
            </div>
          </div>
        </div>

        <div class="hud-card">
          <div class="hud-handle"></div>
          <div class="maneuver-row">
            <div class="maneuver-icon">↗</div>
            <div class="maneuver-info">
              <div class="maneuver-text" id="maneuver-text">Turn right onto Grand Trunk Rd</div>
              <div class="maneuver-dist">in 200m ahead</div>
            </div>
            <div class="lane-box">Right 2<br>Lanes</div>
          </div>

          <div class="time-dist-row">
            <div class="time-val" id="time-val">34 min</div>
            <div class="dist-val">(24 km)</div>
          </div>
          <div class="via-text" id="route-via">via NH-24 via Expressway</div>

          <div class="pill-row">
            <div class="pill">🚗 +5m Parking Buffer</div>
            <div class="pill-toll">TOLL</div>
            <div class="pill" style="border-color: #ff4444; color: #ff4444;">+6m Traffic</div>
          </div>

          <div class="cta-row">
            <button class="nav-btn" onclick="alert('In-App Navigation Active!')">▶ Start Driving</button>
            <a class="handoff-icon-btn" href="https://www.google.com/maps/dir/?api=1&destination=28.495,77.0895&travelmode=driving" target="_blank" title="Open Google Maps">🗺️</a>
            <a class="handoff-icon-btn" href="maps://?daddr=28.495,77.0895&dirflg=d" target="_blank" title="Open Apple Maps">🍏</a>
            <a class="handoff-icon-btn" href="https://waze.com/ul?ll=28.495,77.0895&navigate=yes" target="_blank" title="Open Waze">🚙</a>
          </div>
        </div>
      </div>

      <!-- VIEW 2: METRO TRANSIT -->
      <div id="view-metro" class="metro-view">
        <div class="card-dark" style="background: rgba(0, 229, 255, 0.1); border-color: #00e5ff; text-align: center;">
          <div style="color: #00e5ff; font-weight: 800; font-size: 16px;">LEAVE IN 12 MINS</div>
          <div style="font-size: 12px; color: #c9d1d9; margin-top: 2px;">to catch 1:42 PM Train (Blue Line)</div>
        </div>

        <div class="card-dark">
          <div style="font-size: 13px; font-weight: 800; color: #fff; margin-bottom: 8px;">Next Train in 4 min • Platform 2</div>
          <div style="color: #8b949e; font-size: 11px;">Towards Cyber City • On Time</div>
          <div style="margin: 16px 0; height: 6px; background: #00e5ff; border-radius: 3px; position: relative;">
            <div style="position: absolute; left: 30%; top: -5px; width: 16px; height: 16px; border-radius: 8px; background: #00e5ff; border: 3px solid #fff;"></div>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 11px; color: #00e5ff; font-weight: 700;">
            <span>Central</span>
            <span>Tech Hub</span>
            <span>Cyber City</span>
          </div>
        </div>

        <div class="card-dark">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
            <span style="font-size: 16px;">🚶</span>
            <div><strong style="font-size: 13px;">8 min walk</strong><div style="font-size: 11px; color: #8b949e;">to Central Station (0.4 mi)</div></div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
            <span style="font-size: 16px;">🚇</span>
            <div><strong style="font-size: 13px; color: #00e5ff;">18 min ride (6 stops)</strong><div style="font-size: 11px; color: #8b949e;">Blue Line Express</div></div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 16px;">🚶</span>
            <div><strong style="font-size: 13px;">4 min final walk</strong><div style="font-size: 11px; color: #8b949e;">to DLF Tower B</div></div>
          </div>
        </div>

        <div style="text-align: center; color: #3fb950; font-size: 12px; font-weight: 700;">
          ✓ Parking Buffer: 0 min (Metro Transit)
        </div>
      </div>

      <!-- VIEW 3: UPCOMING TRIPS -->
      <div id="view-trips" class="trips-view">
        <div style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">Google Calendar Trips</div>

        <div class="card-dark" style="border-color: #ff8c00;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="color: #ff8c00; font-size: 11px; font-weight: 800;">2:00 PM • LEAVE SOON (7m)</span>
            <span class="pill" style="font-size: 10px;">🚗 Car</span>
          </div>
          <div style="font-size: 15px; font-weight: 700;">Client Meeting</div>
          <div style="font-size: 12px; color: #8b949e; margin-top: 3px;">DLF Cyber City, Tower B, Gurugram</div>
          <div style="margin-top: 10px; font-size: 11px; color: #00e5ff;">Arrive by 1:55 PM • +5m Parking</div>
        </div>

        <div class="card-dark">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="color: #00e5ff; font-size: 11px; font-weight: 800;">4:30 PM • PLENTY OF TIME</span>
            <span class="pill" style="font-size: 10px;">🚇 Metro</span>
          </div>
          <div style="font-size: 15px; font-weight: 700;">Architecture Review</div>
          <div style="font-size: 12px; color: #8b949e; margin-top: 3px;">Design Studio, Sector 62, Noida</div>
          <div style="margin-top: 10px; font-size: 11px; color: #a0aec0;">Leave at 3:42 PM</div>
        </div>

        <div class="card-dark">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="color: #8b949e; font-size: 11px; font-weight: 800;">8:00 PM</span>
            <span class="pill" style="font-size: 10px;">🚗 Car</span>
          </div>
          <div style="font-size: 15px; font-weight: 700;">Dinner with Team</div>
          <div style="font-size: 12px; color: #8b949e; margin-top: 3px;">Cyber Hub, Gurugram</div>
        </div>
      </div>

      <!-- VIEW 4: WEATHER IMPACT -->
      <div id="view-weather" class="weather-view">
        <div class="card-dark" style="background: rgba(255, 140, 0, 0.12); border-color: #ff8c00;">
          <div style="color: #ffa500; font-weight: 800; font-size: 14px;">DEPARTURE SHIFTED • +12 MIN BUFFER</div>
          <div style="color: #c9d1d9; font-size: 11px; margin-top: 2px;">Heavy Rain & Waterlogging Detected</div>
        </div>

        <div class="card-dark">
          <div style="font-size: 13px; font-weight: 800; margin-bottom: 10px;">Dynamic Buffer Breakdown</div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
            <span>🌧️ Rain slowdown</span>
            <strong style="color: #00e5ff;">+6 mins</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
            <span>🌊 Waterlogging detour</span>
            <strong style="color: #ffb703;">+4 mins</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 13px;">
            <span>👁️ Low visibility safety</span>
            <strong style="color: #ff4444;">+2 mins</strong>
          </div>
          <div style="border-top: 1px solid #30363d; padding-top: 8px; display: flex; justify-content: space-between; font-size: 14px;">
            <strong>Total Weather Buffer:</strong>
            <strong style="color: #00e5ff;">+12 mins</strong>
          </div>
        </div>

        <div style="text-align: center; color: #ffb703; font-size: 12px; font-weight: 600; margin: 12px 0;">
          Recommended Safe Speed: 40-50 km/h
        </div>
      </div>

      <!-- VIEW 5: LIVE WIDGET -->
      <div id="view-widget" class="widget-view">
        <div style="font-size: 13px; font-weight: 800; color: #8b949e; text-align: center; margin-bottom: 12px;">LOCK SCREEN LIVE ACTIVITY</div>
        
        <div style="background: #000; border-radius: 20px; padding: 16px; border: 1.5px solid #30363d;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-weight: 800; font-size: 14px;">Client Meeting</div>
              <div style="color: #8b949e; font-size: 11px;">Arrive: 1:55 PM</div>
            </div>
            <div style="background: rgba(255, 68, 68, 0.2); border: 1px solid #ff4444; color: #ff4444; padding: 4px 8px; border-radius: 8px; font-size: 11px; font-weight: 800;">
              LEAVE IN 7M
            </div>
          </div>
          <div style="height: 1px; background: #21262d; margin: 12px 0;"></div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="color: #00e5ff; font-size: 18px;">↗</span>
            <div style="flex: 1;">
              <div style="font-size: 12px; font-weight: 700;">Turn right onto Grand Trunk Rd in 200m</div>
              <div style="font-size: 11px; color: #8b949e;">NH-24 via Expressway • 34 min drive</div>
            </div>
            <span class="pill-toll" style="font-size: 9px;">TOLL</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Tab Bar -->
    <div class="tab-bar">
      <div class="tab-item active" onclick="switchTab('driving')">
        <span class="tab-icon">🚗</span>
        <span>Driving</span>
      </div>
      <div class="tab-item" onclick="switchTab('metro')">
        <span class="tab-icon">🚇</span>
        <span>Metro</span>
      </div>
      <div class="tab-item" onclick="switchTab('trips')">
        <span class="tab-icon">📅</span>
        <span>Trips</span>
      </div>
      <div class="tab-item" onclick="switchTab('weather')">
        <span class="tab-icon">⛈️</span>
        <span>Weather</span>
      </div>
      <div class="tab-item" onclick="switchTab('widget')">
        <span class="tab-icon">📱</span>
        <span>Widget</span>
      </div>
    </div>
  </div>

  <script>
    function switchTab(tab) {
      document.querySelectorAll('.tab-item').forEach(el => el.classList.remove('active'));
      event.currentTarget.classList.add('active');

      document.getElementById('view-driving').style.display = 'none';
      document.getElementById('view-metro').style.display = 'none';
      document.getElementById('view-trips').style.display = 'none';
      document.getElementById('view-weather').style.display = 'none';
      document.getElementById('view-widget').style.display = 'none';

      if (tab === 'driving') document.getElementById('view-driving').style.display = 'flex';
      if (tab === 'metro') document.getElementById('view-metro').style.display = 'block';
      if (tab === 'trips') document.getElementById('view-trips').style.display = 'block';
      if (tab === 'weather') document.getElementById('view-weather').style.display = 'block';
      if (tab === 'widget') document.getElementById('view-widget').style.display = 'block';
    }

    function applyDetour() {
      document.getElementById('detour-box').style.display = 'none';
      document.getElementById('time-val').innerText = '28 min';
      document.getElementById('route-via').innerText = 'via Service Lane (6 mins saved)';
      document.getElementById('maneuver-text').innerText = 'Merge into Service Lane';
      alert('✅ Route switched! You save 6 minutes.');
    }
  </script>
</body>
</html>
  `);
});

// ─── Interactive Presentation Deck Route ──────────────────────
app.get('/presentation', (_req, res) => {
  res.sendFile(path.join(__dirname, '../presentation.html'));
});

// API routes
app.use('/api', createRouter());

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: config.nodeEnv === 'production'
        ? 'An internal error occurred'
        : err.message,
    },
    timestamp: new Date().toISOString(),
  });
});

// ─── Server Startup ───────────────────────────────────────────
const PORT = config.port;

app.listen(PORT, '0.0.0.0', () => {
  logger.info(`🚀 SILN Backend running on port ${PORT}`);
  logger.info(`   Environment: ${config.nodeEnv}`);
  logger.info(`   Health check: http://localhost:${PORT}/api/health`);
  logger.info(`   LAN URL: http://172.22.218.35:${PORT}/api/health`);

  // Start background schedulers
  pollingScheduler.startEnRouteMonitoringLoop();
  logger.info('   Background schedulers started');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received — shutting down gracefully');
  pollingScheduler.stopAll();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received — shutting down');
  pollingScheduler.stopAll();
  process.exit(0);
});

export default app;
