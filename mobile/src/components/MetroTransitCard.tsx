import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

interface Props {
  trainHeadwayMins?: number;
  departureTimeText?: string;
  nextTrainMins?: number;
  platform?: string;
  destinationName?: string;
}

export const MetroTransitCard: React.FC<Props> = ({
  trainHeadwayMins = 12,
  departureTimeText = '1:42 PM',
  nextTrainMins = 4,
  platform = 'Platform 2',
  destinationName = 'Cyber City',
}) => {
  return (
    <View style={styles.container}>
      {/* Metro Nudge Banner */}
      <View style={styles.topNudgeBanner}>
        <View style={styles.cyanPulseDot} />
        <Text style={styles.nudgeBannerTitle}>LEAVE IN {trainHeadwayMins} MINS</Text>
        <Text style={styles.nudgeBannerSub}>to catch {departureTimeText} Train</Text>
      </View>

      {/* Live Train Card */}
      <View style={styles.liveTrainCard}>
        <MaterialCommunityIcons name="train" size={28} color="#00e5ff" />
        <View style={styles.liveTrainInfo}>
          <Text style={styles.liveTrainTitle}>Next Train in {nextTrainMins} min • {platform}</Text>
          <Text style={styles.liveTrainSub}>Towards {destinationName} • On Time</Text>
        </View>
        <View style={styles.statusPill}>
          <Text style={styles.statusPillText}>LIVE</Text>
        </View>
      </View>

      {/* Subway Line Schematic Diagram */}
      <View style={styles.schematicBox}>
        <Text style={styles.schematicLineName}>Blue Line Metro</Text>
        <View style={styles.trackLine}>
          <View style={styles.stationNodeActive}>
            <View style={styles.innerDotActive} />
          </View>
          <View style={styles.trackSegment} />
          <View style={styles.stationNode} />
          <View style={styles.trackSegment} />
          <View style={styles.stationNode} />
          <View style={styles.trackSegment} />
          <View style={styles.stationNodeTarget}>
            <Ionicons name="location" size={14} color="#0c0f14" />
          </View>
        </View>
        <View style={styles.stationLabelsRow}>
          <Text style={styles.stationLabelActive}>Central</Text>
          <Text style={styles.stationLabel}>Tech Hub</Text>
          <Text style={styles.stationLabel}>Nexus</Text>
          <Text style={styles.stationLabelTarget}>{destinationName}</Text>
        </View>
      </View>

      {/* Multi-Modal Steps Breakdown */}
      <View style={styles.stepsCard}>
        <View style={styles.stepRow}>
          <View style={styles.stepNumCircle}><Ionicons name="walk" size={14} color="#a0aec0" /></View>
          <View style={styles.stepContent}>
            <Text style={styles.stepMain}>8 min walk to Central Station</Text>
            <Text style={styles.stepSub}>Head south on 5th Ave (0.4 mi)</Text>
          </View>
        </View>

        <View style={styles.stepDivider} />

        <View style={styles.stepRow}>
          <View style={[styles.stepNumCircle, { backgroundColor: '#00e5ff' }]}>
            <MaterialCommunityIcons name="subway-variant" size={14} color="#0c0f14" />
          </View>
          <View style={styles.stepContent}>
            <Text style={[styles.stepMain, { color: '#00e5ff' }]}>18 min ride (6 stops) • Blue Line</Text>
            <Text style={styles.stepSub}>Depart platform 2 • Frequent headway</Text>
          </View>
        </View>

        <View style={styles.stepDivider} />

        <View style={styles.stepRow}>
          <View style={styles.stepNumCircle}><Ionicons name="walk" size={14} color="#a0aec0" /></View>
          <View style={styles.stepContent}>
            <Text style={styles.stepMain}>4 min final walk to venue</Text>
            <Text style={styles.stepSub}>Take Gate 3 exit ramp</Text>
          </View>
        </View>
      </View>

      {/* Zero Parking Buffer Pill & Action */}
      <View style={styles.zeroParkingPill}>
        <Ionicons name="checkmark-circle" size={14} color="#2ea043" />
        <Text style={styles.zeroParkingText}>Parking Buffer: 0 min (Metro Transit)</Text>
      </View>

      <TouchableOpacity style={styles.trackerBtn}>
        <Ionicons name="radio" size={18} color="#0c0f14" />
        <Text style={styles.trackerBtnText}>Live Metro Tracker</Text>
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
  topNudgeBanner: {
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#00e5ff',
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 14,
  },
  cyanPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00e5ff',
    marginBottom: 4,
  },
  nudgeBannerTitle: {
    color: '#00e5ff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  nudgeBannerSub: {
    color: '#c9d1d9',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  liveTrainCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d1117',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#30363d',
    marginBottom: 14,
  },
  liveTrainInfo: {
    flex: 1,
    marginLeft: 10,
  },
  liveTrainTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  liveTrainSub: {
    color: '#8b949e',
    fontSize: 11,
    marginTop: 2,
  },
  statusPill: {
    backgroundColor: '#238636',
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 6,
  },
  statusPillText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  schematicBox: {
    backgroundColor: '#0d1117',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#21262d',
    marginBottom: 14,
  },
  schematicLineName: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 12,
  },
  trackLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  trackSegment: {
    flex: 1,
    height: 4,
    backgroundColor: '#00e5ff',
  },
  stationNodeActive: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#00e5ff',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0d1117',
  },
  innerDotActive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00e5ff',
  },
  stationNode: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#00e5ff',
  },
  stationNodeTarget: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#00e5ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stationLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  stationLabelActive: {
    color: '#00e5ff',
    fontSize: 10,
    fontWeight: '700',
  },
  stationLabel: {
    color: '#6e7681',
    fontSize: 10,
  },
  stationLabelTarget: {
    color: '#00e5ff',
    fontSize: 10,
    fontWeight: '800',
  },
  stepsCard: {
    backgroundColor: '#0d1117',
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepNumCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#21262d',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  stepContent: {
    flex: 1,
  },
  stepMain: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  stepSub: {
    color: '#8b949e',
    fontSize: 11,
    marginTop: 1,
  },
  stepDivider: {
    height: 14,
    width: 2,
    backgroundColor: '#30363d',
    marginLeft: 13,
    marginVertical: 4,
  },
  zeroParkingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(46, 160, 67, 0.1)',
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 12,
  },
  zeroParkingText: {
    color: '#3fb950',
    fontSize: 12,
    fontWeight: '600',
  },
  trackerBtn: {
    backgroundColor: '#00e5ff',
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  trackerBtnText: {
    color: '#0c0f14',
    fontSize: 14,
    fontWeight: '800',
  },
});
