import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { WeatherInfo } from '../types';

interface Props {
  weather?: WeatherInfo;
  onRecalculate?: () => void;
}

export const WeatherImpactCard: React.FC<Props> = ({
  weather = {
    condition: 'Heavy Rain',
    temperature: 24,
    visibility: 1200,
    hasRain: true,
    hasSnow: false,
    hasWaterlogging: true,
    windSpeed: 14,
    weatherBufferMins: 12,
    alerts: ['Waterlogging reported on low-lying underpasses'],
  },
  onRecalculate,
}) => {
  return (
    <View style={styles.container}>
      {/* Weather Header Alert */}
      <View style={styles.alertBanner}>
        <Ionicons name="rainy" size={18} color="#ff8c00" />
        <View style={styles.alertTextGroup}>
          <Text style={styles.alertTitle}>DEPARTURE SHIFTED • +{weather.weatherBufferMins} MIN BUFFER</Text>
          <Text style={styles.alertSub}>Weather conditions requiring earlier departure</Text>
        </View>
      </View>

      {/* Conditions Overview */}
      <View style={styles.conditionRow}>
        <View style={styles.conditionIconCircle}>
          <MaterialCommunityIcons name="weather-pouring" size={28} color="#00e5ff" />
        </View>
        <View style={styles.conditionDetails}>
          <Text style={styles.conditionMain}>{weather.condition} & Wet Roads</Text>
          <Text style={styles.visibilityText}>Visibility: {weather.visibility}m • Wind: {weather.windSpeed} km/h</Text>
        </View>
      </View>

      {/* Itemized Dynamic Buffer Breakdown */}
      <Text style={styles.breakdownHeader}>DYNAMIC BUFFER BREAKDOWN</Text>
      <View style={styles.bufferGrid}>
        <View style={styles.bufferItem}>
          <Ionicons name="rainy-outline" size={18} color="#00e5ff" />
          <Text style={styles.bufferValue}>+6m</Text>
          <Text style={styles.bufferLabel}>Rain slowdown</Text>
        </View>

        <View style={styles.bufferItem}>
          <MaterialCommunityIcons name="car-traction-control" size={18} color="#ffb703" />
          <Text style={[styles.bufferValue, { color: '#ffb703' }]}>+4m</Text>
          <Text style={styles.bufferLabel}>Waterlogging</Text>
        </View>

        <View style={styles.bufferItem}>
          <Ionicons name="eye-off-outline" size={18} color="#ff4444" />
          <Text style={[styles.bufferValue, { color: '#ff4444' }]}>+2m</Text>
          <Text style={styles.bufferLabel}>Low visibility</Text>
        </View>
      </View>

      {/* Total Buffer Summary */}
      <View style={styles.totalBufferRow}>
        <Text style={styles.totalBufferLabel}>Total Weather Factor:</Text>
        <Text style={styles.totalBufferHighlight}>+{weather.weatherBufferMins} mins</Text>
      </View>

      <Text style={styles.safeSpeedNote}>Recommended Safe Speed: 40-50 km/h (Wet Pavement)</Text>

      {/* Recalculate CTA */}
      <TouchableOpacity style={styles.recalcBtn} onPress={onRecalculate}>
        <Ionicons name="refresh" size={16} color="#0c0f14" />
        <Text style={styles.recalcBtnText}>Recalculate Route Now</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#161b22',
    borderRadius: 24,
    padding: 18,
    marginHorizontal: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 140, 0, 0.12)',
    borderWidth: 1,
    borderColor: '#ff8c00',
    borderRadius: 14,
    padding: 10,
    marginBottom: 14,
    gap: 8,
  },
  alertTextGroup: {
    flex: 1,
  },
  alertTitle: {
    color: '#ffa500',
    fontSize: 13,
    fontWeight: '800',
  },
  alertSub: {
    color: '#c9d1d9',
    fontSize: 11,
    marginTop: 1,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d1117',
    padding: 12,
    borderRadius: 14,
    marginBottom: 14,
  },
  conditionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  conditionDetails: {
    flex: 1,
  },
  conditionMain: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  visibilityText: {
    color: '#8b949e',
    fontSize: 12,
    marginTop: 2,
  },
  breakdownHeader: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  bufferGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  bufferItem: {
    flex: 1,
    backgroundColor: '#0d1117',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#21262d',
  },
  bufferValue: {
    color: '#00e5ff',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  bufferLabel: {
    color: '#8b949e',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  totalBufferRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
  },
  totalBufferLabel: {
    color: '#c9d1d9',
    fontSize: 13,
    fontWeight: '600',
  },
  totalBufferHighlight: {
    color: '#00e5ff',
    fontSize: 15,
    fontWeight: '800',
  },
  safeSpeedNote: {
    color: '#ffb703',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  recalcBtn: {
    backgroundColor: '#ffa500',
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  recalcBtnText: {
    color: '#0c0f14',
    fontSize: 13,
    fontWeight: '800',
  },
});
