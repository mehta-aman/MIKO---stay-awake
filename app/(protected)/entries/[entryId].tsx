import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoLabel,
  MikoSection,
  MikoText,
  MikoTextInput,
  PrimaryButton,
  QuantityInput,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  StatusBadge,
} from '@/components';
import { formatAlcoholCalories, formatEthanolGrams } from '@/domain/calculations';
import {
  useDeleteConsumptionEntry,
  useEntryDetail,
  useUpdateConsumptionEntry,
} from '@/hooks/useConsumption';
import { navigateBackSafely } from '@/navigation/safeBack';
import { useAppSessionStore } from '@/state/useAppSessionStore';

/**
 * Entry Details screen showing the preserved historical beverage snapshot, transparent
 * calculation breakdown, source provenance, editing, and deletion with confirmation.
 */
export default function EntryDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ entryId?: string | string[] }>();
  const entryId = Array.isArray(params.entryId) ? params.entryId[0] : params.entryId;
  const user = useAppSessionStore((state) => state.user);

  const entryQuery = useEntryDetail(user?.id, entryId);
  const entry = entryQuery.data;

  const updateMutation = useUpdateConsumptionEntry(user?.id, entry?.sessionId ?? '');
  const deleteMutation = useDeleteConsumptionEntry(user?.id, entry?.sessionId ?? '');

  const [editing, setEditing] = useState(false);
  const [volumeText, setVolumeText] = useState('');
  const [abvText, setAbvText] = useState('');
  const [consumedAtText, setConsumedAtText] = useState('');
  const [notesText, setNotesText] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleStartEditing = () => {
    if (!entry) return;
    setVolumeText(String(entry.volumeMl));
    setAbvText(String(entry.abvPercentageSnapshot));
    setConsumedAtText(entry.consumedAt);
    setNotesText(entry.notes ?? '');
    setEditError(null);
    setEditing(true);
  };

  if (entryQuery.isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Entry Details"
          onBack={() => navigateBackSafely(router, '/(protected)/sessions')}
        />
        <LoadingState message="Loading entry..." />
      </ScreenContainer>
    );
  }

  if (entryQuery.isError) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Entry Details"
          onBack={() => navigateBackSafely(router, '/(protected)/sessions')}
        />
        <ErrorState
          title="Could not load entry"
          message={entryQuery.error.message}
          onRetry={() => void entryQuery.refetch()}
        />
      </ScreenContainer>
    );
  }

  if (!entry) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Entry Details"
          onBack={() => navigateBackSafely(router, '/(protected)/sessions')}
        />
        <EmptyState
          title="Entry not found"
          description="This consumption entry may have been removed."
          actionLabel="Back to sessions"
          onAction={() => router.replace('/(protected)/sessions' as never)}
        />
      </ScreenContainer>
    );
  }

  const handleSaveEdit = async () => {
    setEditError(null);
    const vol = Number(volumeText);
    const abv = Number(abvText);
    if (!Number.isFinite(vol) || vol < 0 || volumeText.trim().length === 0) {
      setEditError('Enter a valid non-negative volume in ml.');
      return;
    }
    if (!Number.isFinite(abv) || abv < 0 || abv > 100 || abvText.trim().length === 0) {
      setEditError('Enter a valid ABV percentage between 0 and 100.');
      return;
    }

    try {
      await updateMutation.mutateAsync({
        entryId: entry.id,
        update: {
          volumeMl: vol,
          abvPercentageSnapshot: abv,
          consumedAt: consumedAtText.trim(),
          notes: notesText.trim() || null,
        },
      });
      setEditing(false);
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'Unable to save changes.');
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteMutation.mutateAsync(entry.id);
      setConfirmDeleteOpen(false);
      router.replace(`/(protected)/sessions/${entry.sessionId}` as never);
    } catch (error) {
      setConfirmDeleteOpen(false);
      setEditError(error instanceof Error ? error.message : 'Unable to delete entry right now.');
    }
  };

  return (
    <ScreenContainer testID="entry-detail-screen">
      <ScreenHeader
        title={entry.beverageNameSnapshot}
        subtitle={`${entry.brandNameSnapshot ?? 'Custom'} · ${entry.categoryNameSnapshot ?? 'Beverage'}`}
        onBack={() => navigateBackSafely(router, `/(protected)/sessions/${entry.sessionId}`)}
      />

      <MikoSection title="Calculation Breakdown" subtitle={`Engine v${entry.calculationVersion}`}>
        <MikoCard tone="elevated" elevation="card">
          <View style={styles.stack}>
            <View style={styles.rowBetween}>
              <MikoLabel>Pure ethanol</MikoLabel>
              <StatusBadge
                status={entry.syncStatus === 'synced' ? 'verified' : 'missing'}
                label={entry.syncStatus === 'synced' ? 'Synced' : 'Unsynced draft'}
              />
            </View>
            <MikoHeading level="h1">{formatEthanolGrams(entry.ethanolGrams)}</MikoHeading>
            <MikoCaption>{formatAlcoholCalories(entry.alcoholCalories)}</MikoCaption>
            <MikoText variant="bodySmall" tone="secondary">
              Formula: {entry.volumeMl} ml × ({entry.abvPercentageSnapshot}% / 100) × 0.789 ={' '}
              {entry.ethanolGramsExact} g ethanol
            </MikoText>
            <MikoCaption>
              Alcohol-derived calories estimate: {entry.ethanolGramsExact} g × 7 ={' '}
              {entry.alcoholCaloriesExact} kcal (not total beverage calories).
            </MikoCaption>
          </View>
        </MikoCard>
      </MikoSection>

      <MikoSection
        title="Recorded Snapshot & Provenance"
        subtitle="Preserved independently of future catalogue edits"
      >
        <MikoCard>
          <View style={styles.stack}>
            <MikoCaption>Beverage name snapshot: {entry.beverageNameSnapshot}</MikoCaption>
            <MikoCaption>ABV snapshot: {entry.abvPercentageSnapshot}%</MikoCaption>
            <MikoCaption>Volume: {entry.volumeMl} ml</MikoCaption>
            <MikoCaption>Consumed at: {entry.consumedAt}</MikoCaption>
            <MikoCaption>
              Source: {entry.sourceNameSnapshot ?? 'Not specified'} (
              {entry.verificationStatusSnapshot})
            </MikoCaption>
            {entry.notes ? <MikoCaption>Notes: {entry.notes}</MikoCaption> : null}
          </View>
        </MikoCard>
      </MikoSection>

      {editError ? (
        <ErrorState title="Invalid entry update" message={editError} showMascot={false} />
      ) : null}

      {editing ? (
        <MikoSection title="Edit Entry">
          <MikoCard>
            <View style={styles.stack}>
              <QuantityInput
                label="Volume consumed"
                value={volumeText}
                onChangeText={setVolumeText}
                unit="ml"
                step={30}
                min={0}
                testID="edit-entry-volume-input"
              />
              <QuantityInput
                label="ABV percentage snapshot"
                value={abvText}
                onChangeText={setAbvText}
                unit="%"
                step={0.5}
                min={0}
                max={100}
                testID="edit-entry-abv-input"
              />
              <MikoTextInput
                label="Consumption timestamp (ISO)"
                value={consumedAtText}
                onChangeText={setConsumedAtText}
              />
              <MikoTextInput
                label="Notes"
                value={notesText}
                onChangeText={setNotesText}
                maxLength={500}
              />
              <PrimaryButton
                label="Save changes"
                onPress={handleSaveEdit}
                loading={updateMutation.isPending}
                fullWidth
                testID="save-entry-edit-button"
              />
              <SecondaryButton label="Cancel" onPress={() => setEditing(false)} fullWidth />
            </View>
          </MikoCard>
        </MikoSection>
      ) : (
        <View style={styles.actions}>
          <PrimaryButton
            label="Edit entry"
            onPress={handleStartEditing}
            fullWidth
            testID="edit-entry-button"
          />
          <SecondaryButton
            label="Delete entry"
            onPress={() => setConfirmDeleteOpen(true)}
            fullWidth
            testID="delete-entry-button"
          />
        </View>
      )}

      <ConfirmationDialog
        visible={confirmDeleteOpen}
        title="Delete consumption entry?"
        message="This removes the drink from the session and updates session totals."
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  actions: {
    gap: 10,
  },
});
