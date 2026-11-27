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

// Serve Expo React Native Web App production build
const mobileDistPath = path.join(__dirname, '../mobile/dist');
app.use('/app', express.static(mobileDistPath));
app.use('/_expo', express.static(path.join(mobileDistPath, '_expo')));
app.get('/app', (_req, res) => {
  res.sendFile(path.join(mobileDistPath, 'index.html'));
});
app.get('/app/*', (_req, res) => {
  res.sendFile(path.join(mobileDistPath, 'index.html'));
});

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

    /* Multi-route Selector Strip */
    .route-selector-strip {
      display: flex;
      gap: 6px;
      margin-bottom: 12px;
      overflow-x: auto;
      padding-bottom: 4px;
    }
    .route-chip {
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 10px;
      padding: 6px 10px;
      cursor: pointer;
      font-size: 11px;
      font-weight: 700;
      color: #8b949e;
      white-space: nowrap;
      transition: all 0.2s ease;
    }
    .route-chip.active {
      border-color: #00e5ff;
      background: rgba(0, 229, 255, 0.12);
      color: #00e5ff;
    }

    /* Modal Backdrop & Dialog */
    .modal-overlay {
      display: none;
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.82);
      backdrop-filter: blur(4px);
      z-index: 200;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-box {
      width: 100%;
      background: #161b22;
      border: 1.5px solid #00e5ff;
      border-radius: 20px;
      padding: 18px;
      box-shadow: 0 0 30px rgba(0, 229, 255, 0.2);
    }
    .modal-title {
      font-size: 16px;
      font-weight: 800;
      color: #00e5ff;
      margin-bottom: 4px;
    }
    .modal-sub {
      font-size: 11px;
      color: #8b949e;
      margin-bottom: 14px;
    }
    .form-group {
      margin-bottom: 10px;
    }
    .form-label {
      font-size: 11px;
      color: #c9d1d9;
      font-weight: 700;
      display: block;
      margin-bottom: 4px;
    }
    .form-input {
      width: 100%;
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 8px;
      padding: 8px 10px;
      color: #fff;
      font-size: 12px;
      outline: none;
    }
    .form-input:focus {
      border-color: #00e5ff;
    }
    .modal-btn-row {
      display: flex;
      gap: 8px;
      margin-top: 14px;
    }
    .modal-save-btn {
      flex: 1;
      background: #00e5ff;
      color: #0c0f14;
      font-weight: 800;
      font-size: 13px;
      border: none;
      border-radius: 10px;
      padding: 10px;
      cursor: pointer;
    }
    .modal-cancel-btn {
      background: #21262d;
      color: #c9d1d9;
      font-size: 13px;
      font-weight: 700;
      border: none;
      border-radius: 10px;
      padding: 10px 14px;
      cursor: pointer;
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
    <button onclick="openPlannerModal()" style="margin-left: auto; background: #00e5ff; color: #0c0f14; font-weight: 800; border: none; border-radius: 10px; padding: 6px 14px; font-size: 12px; cursor: pointer;">+ Plan Trip</button>
  </div>

  <div class="phone-frame">
    <!-- Dynamic Island -->
    <div class="island-pill">
      <div class="island-dot"></div>
      <div class="island-cam"></div>
    </div>

    <!-- Dynamic Trip Planner Modal -->
    <div class="modal-overlay" id="planner-modal">
      <div class="modal-box">
        <div class="modal-title">🗓️ Plan & Schedule Trip</div>
        <div class="modal-sub">Calculates traffic, weather & parking buffer automatically</div>
        <div class="form-group">
          <label class="form-label">Event / Destination Title</label>
          <input type="text" id="plan-title" class="form-input" placeholder="e.g. Strategy Summit" value="Strategy Summit" />
        </div>
        <div class="form-group">
          <label class="form-label">Destination Address</label>
          <input type="text" id="plan-address" class="form-input" placeholder="e.g. DLF Cyber City, Gurugram" value="DLF Cyber City, Tower B, Gurugram" />
        </div>
        <div class="form-group">
          <label class="form-label">Travel Mode</label>
          <select id="plan-mode" class="form-input">
            <option value="driving">🚗 Driving (Personal Vehicle)</option>
            <option value="metro">🚇 Metro Transit</option>
            <option value="walking">🚶 Walking</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Arrival Window</label>
          <select id="plan-arrival" class="form-input">
            <option value="30">In 30 minutes</option>
            <option value="45" selected>In 45 minutes</option>
            <option value="60">In 1 hour</option>
            <option value="120">In 2 hours</option>
          </select>
        </div>
        <div class="modal-btn-row">
          <button class="modal-cancel-btn" onclick="closePlannerModal()">Cancel</button>
          <button class="modal-save-btn" onclick="submitCustomTrip()">Calculate & Save</button>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="screen-content">
      <!-- Top Departure Nudge Banner -->
      <div class="nudge-banner" id="nudge-banner">
        <div class="nudge-tag" id="nudge-tag">🚨 LEAVE IN 7 MINS</div>
        <div class="nudge-event" id="nudge-event">Client Meeting at 2:00 PM</div>
        <div class="nudge-target" id="nudge-target">Target Arrival: 1:55 PM (5m buffer)</div>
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

          <!-- Drag Pad & Zoom Control Tools -->
          <div style="position: absolute; right: 12px; bottom: 16px; display: flex; flex-direction: column; gap: 8px; z-index: 20;">
            <div style="background: rgba(13, 17, 23, 0.92); border: 1px solid #30363d; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column;">
              <button onclick="zoomMap(0.2)" style="background: transparent; border: none; color: #00e5ff; font-size: 16px; padding: 6px 10px; cursor: pointer;">+</button>
              <div style="height: 1px; background: #21262d;"></div>
              <button onclick="zoomMap(-0.2)" style="background: transparent; border: none; color: #00e5ff; font-size: 16px; padding: 6px 10px; cursor: pointer;">−</button>
            </div>
            <button onclick="recenterMap()" title="Recenter" style="background: rgba(13, 17, 23, 0.92); border: 1px solid #00e5ff; border-radius: 12px; color: #00e5ff; font-size: 14px; padding: 8px; cursor: pointer;">🎯</button>
          </div>

          <!-- Directional Drag/Pan Pad -->
          <div style="position: absolute; left: 12px; bottom: 16px; width: 68px; height: 68px; border-radius: 34px; background: rgba(13, 17, 23, 0.92); border: 1.5px solid rgba(0, 229, 255, 0.4); display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 2px; z-index: 20;">
            <button onclick="panMap(0, 40)" style="background: none; border: none; color: #00e5ff; font-size: 10px; cursor: pointer;">▲</button>
            <div style="display: flex; justify-content: space-between; width: 100%; padding: 0 4px;">
              <button onclick="panMap(40, 0)" style="background: none; border: none; color: #00e5ff; font-size: 10px; cursor: pointer;">◀</button>
              <span style="font-size: 8px; font-weight: 900; color: #00e5ff;">PAN</span>
              <button onclick="panMap(-40, 0)" style="background: none; border: none; color: #00e5ff; font-size: 10px; cursor: pointer;">▶</button>
            </div>
            <button onclick="panMap(0, -40)" style="background: none; border: none; color: #00e5ff; font-size: 10px; cursor: pointer;">▼</button>
          </div>
        </div>

        <!-- Google Maps Turn-by-Turn In-App Guidance Banner (Active on Start Driving) -->
        <div id="active-nav-banner" style="display: none; background: #082517; border-bottom: 2px solid #00e676; padding: 12px 16px; z-index: 30;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 36px; height: 36px; border-radius: 18px; background: rgba(0, 230, 118, 0.15); border: 1.5px solid #00e676; display: flex; align-items: center; justify-content: center; color: #00e676; font-size: 20px;">↗</div>
            <div style="flex: 1;">
              <div style="font-size: 18px; font-weight: 900; color: #fff;"><span id="nav-live-dist">180</span>m</div>
              <div style="font-size: 12px; color: #fff; font-weight: 700;">Turn right onto Grand Trunk Rd</div>
            </div>
            <button onclick="toggleInAppNav(false)" style="background: #da3633; border: none; border-radius: 8px; color: #fff; font-size: 11px; font-weight: 800; padding: 6px 12px; cursor: pointer;">Exit</button>
          </div>
        </div>

        <div class="hud-card">
          <div class="hud-handle"></div>

          <!-- Dynamic Multi-Route Selector Chips -->
          <div class="route-selector-strip">
            <div class="route-chip active" id="chip-fastest" onclick="selectSimulatorRoute('fastest')">⚡ Fastest (34m Toll)</div>
            <div class="route-chip" id="chip-tollfree" onclick="selectSimulatorRoute('tollfree')">🆓 Toll-Free (45m)</div>
            <div class="route-chip" id="chip-eco" onclick="selectSimulatorRoute('eco')">🌱 Eco Flow (38m)</div>
          </div>

          <div class="maneuver-row">
            <div class="maneuver-icon" id="maneuver-icon">↗</div>
            <div class="maneuver-info">
              <div class="maneuver-text" id="maneuver-text">Turn right onto Grand Trunk Rd</div>
              <div class="maneuver-dist" id="maneuver-dist">in 200m ahead</div>
            </div>
            <div class="lane-box" id="lane-box">Right 2<br>Lanes</div>
          </div>

          <div class="time-dist-row">
            <div class="time-val" id="time-val">34 min</div>
            <div class="dist-val" id="dist-val">(24.5 km)</div>
          </div>
          <div class="via-text" id="route-via">via NH-48 Expressway (Fastest with Toll)</div>

          <div class="pill-row">
            <div class="pill" id="parking-pill">🚗 +5m Parking Buffer</div>
            <div class="pill-toll" id="toll-pill">TOLL ₹80</div>
            <div class="pill" id="traffic-pill" style="border-color: #ff4444; color: #ff4444;">+6m Traffic</div>
          </div>

          <div class="cta-row">
            <button class="nav-btn" onclick="toggleInAppNav(true)">▶ Start Navigation</button>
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
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <div style="font-size: 16px; font-weight: 800;">Google Calendar & Custom Trips</div>
          <button onclick="openPlannerModal()" style="background: #00e5ff; color: #0c0f14; font-weight: 800; border: none; border-radius: 8px; padding: 5px 10px; font-size: 11px; cursor: pointer;">+ Plan Trip</button>
        </div>

        <div id="trips-list-container">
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
      const activeEl = Array.from(document.querySelectorAll('.tab-item')).find(el => el.innerText.toLowerCase().includes(tab));
      if (activeEl) activeEl.classList.add('active');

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

    function selectSimulatorRoute(type) {
      document.querySelectorAll('.route-chip').forEach(c => c.classList.remove('active'));
      const chip = document.getElementById('chip-' + type);
      if (chip) chip.classList.add('active');

      const timeVal = document.getElementById('time-val');
      const distVal = document.getElementById('dist-val');
      const routeVia = document.getElementById('route-via');
      const tollPill = document.getElementById('toll-pill');
      const maneuverText = document.getElementById('maneuver-text');

      if (type === 'fastest') {
        timeVal.innerText = '34 min';
        distVal.innerText = '(24.5 km)';
        routeVia.innerText = 'via NH-48 Expressway (Fastest with Toll)';
        tollPill.style.display = 'inline-block';
        tollPill.innerText = 'TOLL ₹80';
        maneuverText.innerText = 'Turn right onto Grand Trunk Rd';
      } else if (type === 'tollfree') {
        timeVal.innerText = '45 min';
        distVal.innerText = '(29.0 km)';
        routeVia.innerText = 'via Outer Arterial Ring Road (Toll-Free)';
        tollPill.style.display = 'none';
        maneuverText.innerText = 'Take Mahatma Gandhi Marg exit';
      } else if (type === 'eco') {
        timeVal.innerText = '38 min';
        distVal.innerText = '(26.5 km)';
        routeVia.innerText = 'via Southern Green Corridor (Eco Flow)';
        tollPill.style.display = 'none';
        maneuverText.innerText = 'Head south via Ridge Road green corridor';
      }
    }

    function openPlannerModal() {
      document.getElementById('planner-modal').style.display = 'flex';
    }

    function closePlannerModal() {
      document.getElementById('planner-modal').style.display = 'none';
    }

    async function submitCustomTrip() {
      const title = document.getElementById('plan-title').value || 'Custom Journey';
      const address = document.getElementById('plan-address').value || 'Cyber City, Gurugram';
      const mode = document.getElementById('plan-mode').value || 'driving';
      const offsetMins = parseInt(document.getElementById('plan-arrival').value || '45', 10);
      const targetArrival = new Date(Date.now() + offsetMins * 60000).toISOString();

      try {
        const res = await fetch('/api/trips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title,
            destinationAddress: address,
            mode: mode,
            arriveBy: targetArrival,
            venueType: 'commercial'
          })
        });
        const data = await res.json();
        
        closePlannerModal();

        // Update UI with calculated trip
        const calc = data.data?.calculation;
        if (calc) {
          document.getElementById('nudge-event').innerText = title + ' (' + new Date(targetArrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ')';
          document.getElementById('nudge-target').innerText = 'Target Arrival: ' + (calc.dynamicBuffer ? calc.dynamicBuffer.totalBufferMins + 'm total buffer' : 'On-time');
          
          if (calc.route) {
            document.getElementById('time-val').innerText = calc.route.totalDurationMins + ' min';
            document.getElementById('dist-val').innerText = '(' + (calc.route.distanceMeters / 1000).toFixed(1) + ' km)';
            document.getElementById('route-via').innerText = 'via ' + calc.route.summary;
          }

          // Prepend new card to Trips list
          const container = document.getElementById('trips-list-container');
          if (container) {
            const newCard = document.createElement('div');
            newCard.className = 'card-dark';
            newCard.style.borderColor = '#00e5ff';
            newCard.innerHTML = \`
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <span style="color: #00e5ff; font-size: 11px; font-weight: 800;">JUST PLANNED • LEAVE IN \${calc.minutesUntilDeparture}m</span>
                <span class="pill" style="font-size: 10px;">\${mode === 'metro' ? '🚇 Metro' : '🚗 Car'}</span>
              </div>
              <div style="font-size: 15px; font-weight: 700;">\${title}</div>
              <div style="font-size: 12px; color: #8b949e; margin-top: 3px;">\${address}</div>
              <div style="margin-top: 10px; font-size: 11px; color: #00e5ff;">Buffer: +\${calc.dynamicBuffer?.totalBufferMins || 5}m included</div>
            \`;
            container.prepend(newCard);
          }

          alert('🎉 Trip "' + title + '" created and scheduled! SILN engine monitoring enabled.');
          if (mode === 'metro') {
            switchTab('metro');
          } else {
            switchTab('driving');
          }
        }
      } catch (err) {
        alert('Saved locally in simulator: ' + err.message);
        closePlannerModal();
      }
    }

    let mapPanX = 0;
    let mapPanY = 0;
    let mapZoom = 1;
    let navCountdownTimer = null;

    function panMap(dx, dy) {
      mapPanX += dx;
      mapPanY += dy;
      applyMapTransform();
    }

    function zoomMap(delta) {
      mapZoom = Math.max(0.6, Math.min(2.0, mapZoom + delta));
      applyMapTransform();
    }

    function recenterMap() {
      mapPanX = 0;
      mapPanY = 0;
      mapZoom = 1;
      applyMapTransform();
    }

    function applyMapTransform() {
      const canvas = document.querySelector('.map-canvas');
      if (canvas) {
        canvas.style.transform = 'translate(' + mapPanX + 'px, ' + mapPanY + 'px) scale(' + mapZoom + ')';
        canvas.style.transformOrigin = 'center center';
        canvas.style.transition = 'transform 0.2s cubic-bezier(0.2, 0.9, 0.3, 1)';
      }
    }

    function toggleInAppNav(active) {
      const banner = document.getElementById('active-nav-banner');
      const distEl = document.getElementById('nav-live-dist');
      if (active) {
        banner.style.display = 'block';
        let d = 180;
        if (navCountdownTimer) clearInterval(navCountdownTimer);
        navCountdownTimer = setInterval(() => {
          d = d > 20 ? d - 15 : 180;
          if (distEl) distEl.innerText = d;
        }, 1500);
      } else {
        banner.style.display = 'none';
        if (navCountdownTimer) clearInterval(navCountdownTimer);
      }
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
  logger.info(`   LAN URL: http://192.168.1.2:${PORT}/api/health`);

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
