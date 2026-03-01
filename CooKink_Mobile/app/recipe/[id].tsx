import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ImageBackground, TouchableOpacity } from 'react-native';
import { ArrowLeft, Bell, Heart, MoreHorizontal, GripVertical } from 'lucide-react-native';
import Screen from '../../src/components/Screen';
import { COLORS, FONTS, SHADOW } from '../../src/theme';
import { mockRecipeDetail } from '../../src/MOCK_DATA/recipes';
import { cloudinaryPresets, cloudinaryUrl } from '../../src/utils/cloudinary';

export default function RecipeDetail() {
  // MOCK DATA: Khi nối backend, thay mockRecipeDetail bằng fetch GET /api/recipes/:id
  const recipe = mockRecipeDetail;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}
      >
        <ImageBackground
          source={{ uri: cloudinaryUrl(recipe.heroImage, cloudinaryPresets.hero) }}
          style={styles.hero}
        >
          <View style={styles.heroTop}>
            <TouchableOpacity style={styles.heroIcon}>
              <ArrowLeft size={20} color="#fff" />
            </TouchableOpacity>
            <View style={styles.heroActions}>
              <Bell size={20} color="#fff" />
              <Heart size={20} color="#fff" />
              <MoreHorizontal size={20} color="#fff" />
            </View>
          </View>
          <View style={styles.heroOverlay} />
        </ImageBackground>

        <View style={styles.bodyCard}>
          <Text style={styles.title}>{recipe.title}</Text>
          <View style={styles.authorRow}>
            <View style={styles.avatar} />
            <View>
              <Text style={styles.authorName}>{recipe.author.name}</Text>
              <Text style={styles.muted}>
                {recipe.author.handle} · {recipe.author.location}
              </Text>
            </View>
          </View>

          <Text style={styles.note}>{recipe.note}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Nguyên Liệu</Text>
          <Text style={styles.muted}>{recipe.servings}</Text>
          {recipe.ingredients.map((item) => (
            <View key={item} style={styles.ingredientRow}>
              <Text style={styles.ingredientBold}>{item.split(' ')[0]}</Text>
              <Text style={styles.ingredientText}>{item.replace(item.split(' ')[0], '').trim()}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Các bước làm</Text>
            <GripVertical size={22} color={COLORS.muted} />
          </View>
          {recipe.steps.map((step, index) => (
            <View key={step.id} style={styles.stepCard}>
              <View style={styles.stepIndex}>
                <Text style={styles.stepIndexText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step.text}</Text>
              {step.imageUrl ? (
                <Image
                  source={{ uri: cloudinaryUrl(step.imageUrl, cloudinaryPresets.step) }}
                  style={styles.stepImage}
                />
              ) : (
                <View style={styles.stepImage} />
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 120 },
  hero: {
    height: 320,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    marginBottom: -32,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  heroTop: {
    zIndex: 2,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroIcon: {
    width: 36,
    height: 36,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActions: { flexDirection: 'row', gap: 14 },
  bodyCard: {
    marginHorizontal: 18,
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.line,
    ...SHADOW,
  },
  title: { fontFamily: FONTS.title, fontSize: 20, color: COLORS.ink },
  authorRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(47,111,246,0.15)',
  },
  authorName: { fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
  muted: { color: COLORS.muted, fontFamily: FONTS.body, fontSize: 16 },
  note: { marginTop: 12, fontFamily: FONTS.body, color: COLORS.muted, fontSize: 16 },
  section: { paddingHorizontal: 18, marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: FONTS.title, fontSize: 18, color: COLORS.ink, marginBottom: 8 },
  ingredientRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
    flexDirection: 'row',
    gap: 8,
  },
  ingredientBold: { fontFamily: FONTS.bodyBold, color: COLORS.ink, fontSize: 16 },
  ingredientText: { fontFamily: FONTS.body, color: COLORS.ink, fontSize: 16 },
  stepCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    marginBottom: 14,
    ...SHADOW,
  },
  stepIndex: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  stepIndexText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
  stepText: { fontFamily: FONTS.body, color: COLORS.ink, marginBottom: 12, fontSize: 16 },
  stepImage: {
    height: 160,
    borderRadius: 16,
    backgroundColor: '#d9dcea',
  },
});
