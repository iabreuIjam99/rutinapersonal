import { StatusBar } from 'expo-status-bar';
import { Suspense, useCallback, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SQLiteProvider } from 'expo-sqlite';
import { migrateDb } from './src/database/database';
import OnboardingScreen, { type OnboardingData } from './src/screens/OnboardingScreen';
import ProfileResultsScreen from './src/screens/ProfileResultsScreen';
import MealPlanScreen from './src/screens/MealPlanScreen';
import WorkoutPlanScreen from './src/screens/WorkoutPlanScreen';
import { calculateHealthMetrics } from './src/utils/CoachLogic';

type Screen = 'onboarding' | 'results' | 'meals' | 'workout';

export default function App() {
  const [screen, setScreen] = useState<Screen>('onboarding');
  const [profile, setProfile] = useState<OnboardingData | null>(null);
  const [impactLevel, setImpactLevel] = useState<'low' | 'moderate' | 'high'>('moderate');

  const handleOnboardingComplete = useCallback((data: OnboardingData) => {
    const metrics = calculateHealthMetrics({
      weight_kg: data.weightKg,
      height_cm: data.heightCm,
      age: data.age,
      sex: data.sex,
      goal: data.goal,
    });
    setProfile(data);
    setImpactLevel(metrics.impactLevel);
    setScreen('results');
  }, []);

  const handleBackToOnboarding = useCallback(() => {
    setScreen('onboarding');
  }, []);

  return (
    <Suspense fallback={<LoadingFallback />}>
      <SQLiteProvider databaseName="goldopo.db" onInit={migrateDb} useSuspense>
        <StatusBar style="light" />
        {screen === 'onboarding' && (
          <OnboardingScreen onComplete={handleOnboardingComplete} />
        )}
        {screen === 'results' && profile !== null && (
          <ProfileResultsScreen
            name={profile.name}
            weightKg={profile.weightKg}
            heightCm={profile.heightCm}
            age={profile.age}
            sex={profile.sex}
            country={profile.country}
            goal={profile.goal}
            onStartPlan={() => setScreen('workout')}
            onViewMeals={() => setScreen('meals')}
            onEditProfile={handleBackToOnboarding}
          />
        )}
        {screen === 'meals' && profile !== null && (
          <MealPlanScreen
            country={profile.country}
            goal={profile.goal}
            onBack={() => setScreen('results')}
          />
        )}
        {screen === 'workout' && (
          <WorkoutPlanScreen
            impactLevel={impactLevel}
            onBack={() => setScreen('results')}
          />
        )}
      </SQLiteProvider>
    </Suspense>
  );
}

function LoadingFallback() {
  return (
    <View style={loadingStyles.root}>
      <ActivityIndicator size="large" color="#00E5FF" />
      <Text style={loadingStyles.text}>Inicializando GoldoPo...</Text>
    </View>
  );
}

const loadingStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0E17',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  text: {
    fontSize: 16,
    color: '#8B92A8',
  },
});
