import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import api from '../../services/api';
import { COLORS } from '../../utils/constants';
import LabourCard from '../../components/LabourCard';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

export default function NearbyLabourersScreen({ route, navigation }) {
  const { category = 'All', maxRate, rateType } = route.params || {};
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.get('/labour/search', { params: { category, maxRate, rateType } });
        setWorkers(res.data.labourers || []);
      } catch {
        setWorkers([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [category, maxRate, rateType]);

  if (loading) return <LoadingState message="Loading nearby workers..." />;

  return (
    <ScrollView style={styles.container}>
      {workers.length === 0 ? (
        <EmptyState title="No matching workers" subtitle="Adjust rate filters or select another trade." />
      ) : (
        workers.map((w) => (
          <LabourCard
            key={w.userId?._id || w.userId}
            worker={w}
            onViewProfile={() => navigation.navigate('LabourProfile', { labourId: w.userId?._id || w.userId, worker: w })}
            onBookNow={() => navigation.navigate('BookingForm', { worker: w })}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
});
