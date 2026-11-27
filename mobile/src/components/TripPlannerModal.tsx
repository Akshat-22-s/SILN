import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CreateCustomTripRequest, TravelMode, TripPlanResponse } from '../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaveTrip: (tripData: CreateCustomTripRequest) => Promise<TripPlanResponse | null>;
}

export const TripPlannerModal: React.FC<Props> = ({
  visible,
  onClose,
  onSaveTrip,
}) => {
  const [title, setTitle] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [mode, setMode] = useState<TravelMode>('driving');
  const [arriveOffsetMins, setArriveOffsetMins] = useState<number>(45);
  const [venueType, setVenueType] = useState<'commercial' | 'airport' | 'standard' | 'hospital'>('commercial');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const presetDestinations = [
    { name: 'DLF Cyber City, Tower B, Gurugram', short: 'Cyber City', type: 'commercial' as const },
    { name: 'IGI Airport, Terminal 3, New Delhi', short: 'IGI Airport T3', type: 'airport' as const },
    { name: 'Connaught Place, Inner Circle, New Delhi', short: 'Connaught Place', type: 'commercial' as const },
    { name: 'Design Studio, Sector 62, Noida', short: 'Sector 62 Noida', type: 'standard' as const },
  ];

  const presetTitles = ['Client Meeting', 'Flight Departure', 'Project Review', 'Dinner Gathering'];

  const timeOptions = [
    { label: 'In 30 mins', mins: 30 },
    { label: 'In 45 mins', mins: 45 },
    { label: 'In 1 hour', mins: 60 },
    { label: 'In 2 hours', mins: 120 },
  ];

  const handleSelectPresetDest = (item: typeof presetDestinations[0]) => {
    setDestinationAddress(item.name);
    setVenueType(item.type);
    if (!title) {
      setTitle(item.short);
    }
  };

  const getComputedArrivalTime = () => {
    const d = new Date(Date.now() + arriveOffsetMins * 60000);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleSave = async () => {
    if (!destinationAddress.trim()) {
      setErrorMsg('Please enter or select a destination address.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const targetArrivalDate = new Date(Date.now() + arriveOffsetMins * 60000).toISOString();
      const payload: CreateCustomTripRequest = {
        title: title.trim() || destinationAddress.split(',')[0],
        destinationAddress: destinationAddress.trim(),
        arriveBy: targetArrivalDate,
        mode,
        venueType,
      };

      const result = await onSaveTrip(payload);
      if (result) {
        // Reset form
        setTitle('');
        setDestinationAddress('');
        setArriveOffsetMins(45);
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to calculate and save trip plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.compassCircle}>
                <Ionicons name="calendar-outline" size={18} color="#00e5ff" />
              </View>
              <View>
                <Text style={styles.titleText}>Plan & Schedule New Trip</Text>
                <Text style={styles.subText}>Autonomous Departure & Buffer Calculator</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={20} color="#8b949e" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollBody} contentContainerStyle={styles.scrollContent}>
            {errorMsg && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color="#ff4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {/* Trip Title */}
            <View style={styles.section}>
              <Text style={styles.fieldLabel}>Trip / Meeting Title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Executive Interview, Flight Departure"
                placeholderTextColor="#6e7681"
                value={title}
                onChangeText={setTitle}
              />
              <View style={styles.pillsRow}>
                {presetTitles.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.smallPill, title === t && styles.smallPillActive]}
                    onPress={() => setTitle(t)}
                  >
                    <Text style={[styles.smallPillText, title === t && styles.smallPillTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Destination Address */}
            <View style={styles.section}>
              <Text style={styles.fieldLabel}>Destination Venue or Address</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. DLF Cyber City, Tower B, Gurugram"
                placeholderTextColor="#6e7681"
                value={destinationAddress}
                onChangeText={setDestinationAddress}
              />
              <Text style={styles.subFieldHint}>Popular Business & Transit Hubs:</Text>
              <View style={styles.pillsRow}>
                {presetDestinations.map((p) => (
                  <TouchableOpacity
                    key={p.short}
                    style={[
                      styles.destPill,
                      destinationAddress === p.name && styles.destPillActive,
                    ]}
                    onPress={() => handleSelectPresetDest(p)}
                  >
                    <Ionicons name="location" size={12} color={destinationAddress === p.name ? '#00e5ff' : '#8b949e'} />
                    <Text style={[styles.destPillText, destinationAddress === p.name && styles.destPillTextActive]}>
                      {p.short}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Target Arrival Time */}
            <View style={styles.section}>
              <View style={styles.labelWithPreview}>
                <Text style={styles.fieldLabel}>Target Arrival Time</Text>
                <Text style={styles.computedTimeText}>Arrive by: {getComputedArrivalTime()}</Text>
              </View>
              <View style={styles.grid2x2}>
                {timeOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={[
                      styles.timeOptBtn,
                      arriveOffsetMins === opt.mins && styles.timeOptBtnActive,
                    ]}
                    onPress={() => setArriveOffsetMins(opt.mins)}
                  >
                    <Ionicons
                      name="time-outline"
                      size={14}
                      color={arriveOffsetMins === opt.mins ? '#00e5ff' : '#8b949e'}
                    />
                    <Text style={[styles.timeOptText, arriveOffsetMins === opt.mins && styles.timeOptTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Travel Mode Selector */}
            <View style={styles.section}>
              <Text style={styles.fieldLabel}>Preferred Travel Mode</Text>
              <View style={styles.modeRow}>
                <TouchableOpacity
                  style={[styles.modeCard, mode === 'driving' && styles.modeCardActive]}
                  onPress={() => setMode('driving')}
                >
                  <Ionicons name="car" size={18} color={mode === 'driving' ? '#00e5ff' : '#8b949e'} />
                  <Text style={[styles.modeCardText, mode === 'driving' && styles.modeCardTextActive]}>Driving</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modeCard, mode === 'metro' && styles.modeCardActive]}
                  onPress={() => setMode('metro')}
                >
                  <MaterialCommunityIcons name="subway" size={18} color={mode === 'metro' ? '#00e5ff' : '#8b949e'} />
                  <Text style={[styles.modeCardText, mode === 'metro' && styles.modeCardTextActive]}>Metro</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modeCard, mode === 'walking' && styles.modeCardActive]}
                  onPress={() => setMode('walking')}
                >
                  <Ionicons name="walk" size={18} color={mode === 'walking' ? '#00e5ff' : '#8b949e'} />
                  <Text style={[styles.modeCardText, mode === 'walking' && styles.modeCardTextActive]}>Walking</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Venue Zone & Buffer Impact */}
            <View style={styles.section}>
              <Text style={styles.fieldLabel}>Venue Zone & Parking Buffer</Text>
              <View style={styles.zoneRow}>
                <TouchableOpacity
                  style={[styles.zonePill, venueType === 'commercial' && styles.zonePillActive]}
                  onPress={() => setVenueType('commercial')}
                >
                  <Text style={[styles.zonePillText, venueType === 'commercial' && styles.zonePillTextActive]}>
                    Corporate CBD (+8m)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.zonePill, venueType === 'airport' && styles.zonePillActive]}
                  onPress={() => setVenueType('airport')}
                >
                  <Text style={[styles.zonePillText, venueType === 'airport' && styles.zonePillTextActive]}>
                    Airport (+15m)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.zonePill, venueType === 'standard' && styles.zonePillActive]}
                  onPress={() => setVenueType('standard')}
                >
                  <Text style={[styles.zonePillText, venueType === 'standard' && styles.zonePillTextActive]}>
                    Standard (+5m)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Mathematical Engine Summary Card */}
            <View style={styles.formulaCard}>
              <View style={styles.formulaHeader}>
                <Ionicons name="calculator-outline" size={15} color="#ffb703" />
                <Text style={styles.formulaTitle}>Autonomous Calculation Preview</Text>
              </View>
              <Text style={styles.formulaFormula}>
                T_depart = {getComputedArrivalTime()} - Transit (~34m) - Buffer (+{venueType === 'airport' ? '15m' : venueType === 'commercial' ? '8m' : '5m'})
              </Text>
              <Text style={styles.formulaNudge}>
                🚨 Nudge triggered at: ~{new Date(Date.now() + (arriveOffsetMins - 45) * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </ScrollView>

          {/* Footer Submit Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSave}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#0c0f14" size="small" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={16} color="#0c0f14" />
                  <Text style={styles.submitBtnText}>Calculate & Schedule Trip</Text>
                  <Ionicons name="arrow-forward" size={16} color="#0c0f14" />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0d1117',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: '#30363d',
    maxHeight: '90%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#21262d',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  compassCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#00e5ff',
  },
  titleText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  subText: {
    color: '#8b949e',
    fontSize: 11,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: '#161b22',
  },
  scrollBody: {
    maxHeight: 520,
  },
  scrollContent: {
    padding: 20,
    gap: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: '#ff4444',
    padding: 10,
    borderRadius: 10,
  },
  errorText: {
    color: '#ff7b72',
    fontSize: 12,
    flex: 1,
  },
  section: {
    gap: 8,
  },
  fieldLabel: {
    color: '#c9d1d9',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  labelWithPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  computedTimeText: {
    color: '#00e5ff',
    fontSize: 11,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  smallPill: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  smallPillActive: {
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  smallPillText: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '600',
  },
  smallPillTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  subFieldHint: {
    color: '#8b949e',
    fontSize: 10,
    marginTop: 2,
  },
  destPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  destPillActive: {
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  destPillText: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '600',
  },
  destPillTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  grid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeOptBtn: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    paddingVertical: 10,
    borderRadius: 10,
  },
  timeOptBtnActive: {
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  timeOptText: {
    color: '#8b949e',
    fontSize: 12,
    fontWeight: '600',
  },
  timeOptTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    paddingVertical: 10,
    borderRadius: 10,
  },
  modeCardActive: {
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  modeCardText: {
    color: '#8b949e',
    fontSize: 12,
    fontWeight: '600',
  },
  modeCardTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  zoneRow: {
    flexDirection: 'row',
    gap: 8,
  },
  zonePill: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    paddingVertical: 8,
    borderRadius: 8,
  },
  zonePillActive: {
    borderColor: '#ffb703',
    backgroundColor: 'rgba(255, 183, 3, 0.12)',
  },
  zonePillText: {
    color: '#8b949e',
    fontSize: 10,
    fontWeight: '600',
  },
  zonePillTextActive: {
    color: '#ffb703',
    fontWeight: '700',
  },
  formulaCard: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#ffb703',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  formulaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  formulaTitle: {
    color: '#ffb703',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  formulaFormula: {
    color: '#f0f6fc',
    fontSize: 11.5,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  formulaNudge: {
    color: '#00e5ff',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#21262d',
  },
  submitBtn: {
    backgroundColor: '#00e5ff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: '#00e5ff',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#0c0f14',
    fontSize: 14,
    fontWeight: '800',
  },
});
