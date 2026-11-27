# 🧭 Should I Leave Now? (SILN)

Autonomous, context-aware transit and navigation assistant.

---

## 📁 Project Architecture

- **`src/`** — Backend Engine (Node.js, TypeScript, Express, Google Maps, Calendar, Weather APIs)
- **`mobile/`** — Mobile Frontend App (React Native, Expo, Dark-mode Navigation HUD)

---

## 🚀 How to Run

### Step 1: Start Backend Server (Terminal 1)
```powershell
# From root directory:
npm run dev
# Server starts at http://localhost:3000
# Health check: http://localhost:3000/api/health
```

### Step 2: Start Mobile App (Terminal 2)
```powershell
cd mobile
npx expo start
```
From the Expo terminal:
- Press **`w`** to open and preview directly in your **Web Browser**!
- Or scan the terminal QR code using **Expo Go** on your real **iPhone or Android** phone!

---

## 🧪 Testing
```powershell
npm test
# Runs 12 unit and integration tests across Departure Engine, Navigation, and APIs
```

## 🎬 End-to-End Simulation
```powershell
npx ts-node src/demo.ts
# Simulates full calendar event -> departure calculation -> push nudge -> navigation -> detour proposal
```
