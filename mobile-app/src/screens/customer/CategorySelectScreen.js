import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, LABOUR_CATEGORIES } from '../../utils/constants';
import { useLanguage } from '../../context/LanguageContext';

export default function CategorySelectScreen({ navigation }) {
  const { language } = useLanguage();

  return (
    <View style={styles.container}>
      <FlatList
        data={LABOUR_CATEGORIES}
        numColumns={2}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: 12 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('NearbyLabourers', { category: item.id })}
          >
            <Ionicons name={item.icon} size={26} color={COLORS.primary} />
            <Text style={styles.label}>{language === 'hi' ? item.hi : item.en}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18, marginBottom: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  label: { marginTop: 8, fontSize: 14, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
});
