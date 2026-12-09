import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import api from '../../services/api';
import { COLORS } from '../../utils/constants';
import EmptyState from '../../components/EmptyState';

export default function CommissionHistoryScreen() {
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    api.get('/wallet').then((res) => setTransactions(res.data.transactions || [])).catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container}>
      {transactions.length === 0 ? (
        <EmptyState title="No wallet transactions yet" subtitle="₹10 commission deductions and top-ups appear here." />
      ) : (
        transactions.map((tx) => (
          <View key={tx._id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.desc}>{tx.description}</Text>
              <Text style={styles.ref}>{tx.referenceId}</Text>
            </View>
            <Text style={[styles.amt, { color: tx.amount < 0 ? COLORS.danger : COLORS.success }]}>
              {tx.amount < 0 ? `-₹${Math.abs(tx.amount)}` : `+₹${tx.amount}`}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  desc: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  ref: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  amt: { fontSize: 16, fontWeight: '800' },
});
