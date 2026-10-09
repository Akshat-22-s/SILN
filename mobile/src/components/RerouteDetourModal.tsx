import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RerouteProposal } from '../types';

interface Props {
  proposal: RerouteProposal;
  onAccept: () => void;
  onDismiss: () => void;
}

export const RerouteDetourModal: React.FC<Props> = ({ proposal, onAccept, onDismiss }) => {
  return (
    <View style={styles.bannerContainer}>
      <View style={styles.topRow}>
        <View style={styles.warningIconCircle}>
          <Ionicons name="warning" size={20} color="#ffb703" />
        </View>
        <View style={styles.textColumn}>
          <Text style={styles.titleText}>Faster Detour Found</Text>
          <Text style={styles.reasonText}>{proposal.reason}</Text>
        </View>
        <TouchableOpacity style={styles.closeBtn} onPress={onDismiss}>
          <Ionicons name="close" size={18} color="#8b949e" />
        </TouchableOpacity>
      </View>

      <View style={styles.actionRow}>
        <View style={styles.timeSavedBadge}>
          <Text style={styles.timeSavedText}>Saves {proposal.timeSavedMins} min</Text>
        </View>

        <TouchableOpacity style={styles.switchRouteBtn} onPress={onAccept}>
          <Ionicons name="swap-horizontal" size={16} color="#0c0f14" />
          <Text style={styles.switchBtnText}>Switch Route</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: '#1c2128',
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#ffb703',
    shadowColor: '#ffb703',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  warningIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 183, 3, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  textColumn: {
    flex: 1,
  },
  titleText: {
    color: '#ffb703',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  reasonText: {
    color: '#e6edf3',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 3,
    lineHeight: 16,
  },
  closeBtn: {
    padding: 4,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#30363d',
  },
  timeSavedBadge: {
    backgroundColor: 'rgba(46, 160, 67, 0.2)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2ea043',
  },
  timeSavedText: {
    color: '#3fb950',
    fontSize: 12,
    fontWeight: '700',
  },
  switchRouteBtn: {
    backgroundColor: '#ffb703',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  switchBtnText: {
    color: '#0c0f14',
    fontSize: 13,
    fontWeight: '800',
  },
});
