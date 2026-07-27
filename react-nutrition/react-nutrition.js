// App.js
import React, { useState, useEffect } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

/* ========== Mock database ========== */
const mockDatabase = {
  "scrambled eggs": { calories: 150, protein: 12, carbs: 1, fat: 11, allergens: ["eggs"] },
  pancakes: { calories: 220, protein: 5, carbs: 28, fat: 9, allergens: ["gluten", "milk", "eggs"] },
  rice: { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, allergens: [] },
  "grilled cheese": { calories: 340, protein: 10, carbs: 32, fat: 19, allergens: ["gluten", "milk"] },
  "pork potstickers": { calories: 53, protein: 2, carbs: 8, fat: 1.5, allergens: ["pork", "soy", "gluten"] },
};

/* ========== Utilities ========== */
function convertToGrams(amount, unit) {
  const conversions = {
    g: 1,
    kg: 1000,
    oz: 28.35,
    lb: 453.6,
    ml: 1, // assume density 1g/ml for liquids
    cup: 240,
    tbsp: 15,
    tsp: 5,
  };
  const key = (unit || "g").toLowerCase();
  const factor = conversions[key] ?? 1;
  return amount * factor;
}

function fetchFromMock(foodName, grams) {
  const entry = mockDatabase[foodName.toLowerCase()];
  if (!entry) return null;
  const scale = grams / 100;
  return {
    food: foodName,
    serving: `${grams}g`,
    calories: Number((entry.calories * scale).toFixed(0)),
    protein: Number((entry.protein * scale).toFixed(1)),
    carbs: Number((entry.carbs * scale).toFixed(1)),
    fat: Number((entry.fat * scale).toFixed(1)),
    allergens: entry.allergens || [],
  };
}

async function calculateNutrition(foodName, amount, unit = "g", useMock = true) {
  const grams = convertToGrams(Number(amount) || 0, unit || "g");
  if (useMock) return fetchFromMock(foodName, grams);
  // In RN, we don't have DB access, so fallback to mock.
  return fetchFromMock(foodName, grams);
}

function checkAllergens(item, restrictedAllergens) {
  if (!item?.allergens?.length) return null;
    const found = item.allergens.filter((a) => restrictedAllergens.includes(a.toLowerCase()));
  if (found.length > 0) {
    return `WARNING: ${item.food} contains: ${found.join(", ")}`;
  }
  return null;
}

function getDietGoals(mode) {
  const modes = {
    balanced: { calories: 2000, protein: 50, carbs: 275, fat: 70 },
    highprotein: { calories: 2200, protein: 120, carbs: 200, fat: 70 },
    lowcarb: { calories: 1800, protein: 80, carbs: 100, fat: 75 },
    lowfat: { calories: 1800, protein: 70, carbs: 250, fat: 40 },
  };
  return modes[mode] || null;
}

function compareToDailyGoals(totals, userGoals) {
  const summary = {};
  for (const key of ["calories", "protein", "carbs", "fat"]) {
    const consumed = Number(totals[key]);
    const goal = Number(userGoals[key]);
    const remaining = goal - consumed;
    summary[key] = {
      consumed: consumed.toFixed(1),
      goal,
      remaining: remaining.toFixed(1),
      status: consumed > goal ? "Exceeded" : consumed < goal * 0.9 ? "Below goal" : "Within limit",
    };
  }
  return summary;
}

function calculateHealthScore(totals, userGoals) {
  const calorieRatio = totals.calories / userGoals.calories;
  const proteinRatio = totals.protein / userGoals.protein;
  const carbRatio = totals.carbs / userGoals.carbs;
  const fatRatio = totals.fat / userGoals.fat;

  const balancePenalty =
    Math.abs(1 - proteinRatio) * 15 +
    Math.abs(1 - carbRatio) * 10 +
    Math.abs(1 - fatRatio) * 10 +
    Math.abs(1 - calorieRatio) * 20;
  const score = Math.max(0, 100 - balancePenalty);
  return Number(score.toFixed(1));
}

/* ========== Storage helpers ========== */
const STORAGE_KEY = "@saved_meals_v1";

async function saveMealToStorage(mealItems, totals) {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    const existing = json ? JSON.parse(json) : [];
    const timestamp = new Date().toISOString();
    const entry = { id: `${Date.now()}`, date: timestamp, items: mealItems, totals };
    const newArr = [entry, ...existing];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newArr));
    return entry;
  } catch (e) {
    console.error("Error saving meal:", e);
    throw e;
  }
}

async function getAllSavedMeals() {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    return json ? JSON.parse(json) : [];
  } catch (e) {
    console.error("Error reading meals:", e);
    return [];
  }
}

async function clearAllMeals() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

/* ========== Main App Component ========== */
export default function App() {
  // UI state
  const [restricted, setRestricted] = useState(""); // comma-separated
  const [restrictedArray, setRestrictedArray] = useState([]);
  const [dietMode, setDietMode] = useState("balanced");
  const [userGoals, setUserGoals] = useState(getDietGoals("balanced"));

  // Inputs for adding meal items
  const [food, setFood] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState("g");

  // current meal items list
  const [mealItems, setMealItems] = useState([]);

  // results
  const [results, setResults] = useState({ items: [], totals: { calories: 0, protein: 0, carbs: 0, fat: 0 }, warnings: [] });
  const [healthScore, setHealthScore] = useState(null);

  // saved meals list (for weekly summary etc)
  const [savedMeals, setSavedMeals] = useState([]);

  useEffect(() => {
    setRestrictedArray(
      restricted
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    );
  }, [restricted]);

  useEffect(() => {
    async function load() {
      const items = await getAllSavedMeals();
      setSavedMeals(items);
    }
    load();
  }, []);

  /* Add an item to the current meal */
  function addItemToMeal() {
    if (!food.trim() || !amount) {
      Alert.alert("Missing input", "Please enter a food name and amount.");
      return;
    }
    const item = { food: food.trim(), amount: Number(amount), unit: unit || "g" };
    setMealItems((s) => [...s, item]);
    setFood("");
    setAmount("");
    setUnit("g");
  }

  /* Remove an item from meal by index */
  function removeItem(index) {
    setMealItems((s) => s.filter((_, i) => i !== index));
  }

  /* Calculate meal nutrition (uses mock DB) */
  async function handleCalculateMeal() {
    if (mealItems.length === 0) {
      Alert.alert("No items", "Add at least one food item.");
      return;
    }
    const resultsArr = [];
    const warningsArr = [];
    for (const item of mealItems) {
      const nutrition = await calculateNutrition(item.food, item.amount, item.unit, true);
      if (nutrition) {
        const warning = checkAllergens(nutrition, restrictedArray);
        if (warning) warningsArr.push(warning);
        resultsArr.push(nutrition);
      } else {
        warningsArr.push(`No data for ${item.food}`);
      }
    }
    const totals = resultsArr.reduce(
      (acc, it) => {
        acc.calories += Number(it.calories);
        acc.protein += Number(it.protein);
        acc.carbs += Number(it.carbs);
        acc.fat += Number(it.fat);
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    setResults({ items: resultsArr, totals, warnings: warningsArr });

    // compute health score relative to current userGoals
    const score = calculateHealthScore(totals, userGoals);
    setHealthScore(score);
  }

  /* Save the computed meal to storage */
  async function handleSaveMeal() {
    if (!results.items.length) {
      Alert.alert("Nothing to save", "Calculate the meal before saving.");
      return;
    }
    try {
      const saved = await saveMealToStorage(results.items, results.totals);
      setSavedMeals((s) => [saved, ...s]);
      Alert.alert("Saved", `Meal saved (id: ${saved.id})`);
    } catch (e) {
      Alert.alert("Error", "Could not save meal.");
    }
  }

  /* Compute weekly summary from savedMeals */
  function computeWeeklySummary() {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekly = savedMeals.filter((m) => new Date(m.date) >= sevenDaysAgo);

    if (weekly.length === 0) {
      return { message: "No meals logged this week." };
    }

    const weeklyTotals = weekly.reduce(
      (acc, meal) => {
        acc.calories += Number(meal.totals.calories);
        acc.protein += Number(meal.totals.protein);
        acc.carbs += Number(meal.totals.carbs);
        acc.fat += Number(meal.totals.fat);
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    const avg = {
      calories: Number((weeklyTotals.calories / 7).toFixed(1)),
      protein: Number((weeklyTotals.protein / 7).toFixed(1)),
      carbs: Number((weeklyTotals.carbs / 7).toFixed(1)),
      fat: Number((weeklyTotals.fat / 7).toFixed(1)),
    };

    return { weeklyTotals, avg, daysLogged: weekly.length };
  }

  function setMode(mode) {
    setDietMode(mode);
    setUserGoals(getDietGoals(mode));
  }

  /* Reset stored meals (for testing) */
  async function handleClearStoredMeals() {
    Alert.alert("Confirm", "Clear all stored meals?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          await clearAllMeals();
          setSavedMeals([]);
          Alert.alert("Cleared", "All stored meals removed.");
        },
      },
    ]);
  }

  const weeklySummary = computeWeeklySummary();
  const goalComparison = results.totals ? compareToDailyGoals(results.totals, userGoals) : null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Nutrition Calculator (React Native)</Text>

        <View style={styles.section}>
          <Text style={styles.label}>Allergen restrictions (comma-separated)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. gluten, dairy"
            value={restricted}
            onChangeText={setRestricted}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Diet mode</Text>
          <View style={styles.modeRow}>
            {[
              { key: "balanced", label: "Balanced" },
              { key: "highprotein", label: "High Protein" },
              { key: "lowcarb", label: "Low Carb" },
              { key: "lowfat", label: "Low Fat" },
            ].map((m) => (
              <TouchableOpacity
                key={m.key}
                style={[styles.modeBtn, dietMode === m.key && styles.modeBtnActive]}
                onPress={() => setMode(m.key)}
              >
                <Text style={styles.modeBtnText}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.small}>Current goals: {JSON.stringify(userGoals)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Add meal item</Text>
          <TextInput style={styles.input} placeholder="Food name" value={food} onChangeText={setFood} />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1, marginRight: 8 }]}
              placeholder="Amount (numeric)"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TextInput style={[styles.input, { width: 80 }]} placeholder="Unit (g,cup,oz)" value={unit} onChangeText={setUnit} />
          </View>
          <Button title="Add item" onPress={addItemToMeal} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Current meal items</Text>
          {mealItems.length === 0 ? (
            <Text style={styles.small}>No items added</Text>
          ) : (
            <FlatList
              data={mealItems}
              keyExtractor={(_, i) => String(i)}
              renderItem={({ item, index }) => (
                <View style={styles.itemRow}>
                  <Text>
                    {item.amount} {item.unit} — {item.food}
                  </Text>
                  <TouchableOpacity onPress={() => removeItem(index)}>
                    <Text style={styles.remove}>Remove</Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          )}
        </View>

        <View style={styles.section}>
          <Button title="Calculate nutrition" onPress={handleCalculateMeal} />
        </View>

        {results.items.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.label}>Meal Breakdown</Text>
            {results.items.map((it, idx) => (
              <Text key={idx}>
                - {it.food}: {it.calories} kcal, {it.protein} g protein, {it.carbs} g carbs, {it.fat} g fat
              </Text>
            ))}

            {results.warnings.length > 0 && (
              <>
                <Text style={[styles.label, { marginTop: 8 }]}>Allergen / Warnings</Text>
                {results.warnings.map((w, i) => (
                  <Text key={i} style={styles.warning}>
                    {w}
                  </Text>
                ))}
              </>
            )}

            <Text style={[styles.label, { marginTop: 8 }]}>Totals</Text>
            <Text>Calories: {results.totals.calories.toFixed(0)} kcal</Text>
            <Text>Protein: {results.totals.protein.toFixed(1)} g</Text>
            <Text>Carbs: {results.totals.carbs.toFixed(1)} g</Text>
            <Text>Fat: {results.totals.fat.toFixed(1)} g</Text>

            {goalComparison && (
              <>
                <Text style={[styles.label, { marginTop: 8 }]}>Comparison to Daily Goals</Text>
                {Object.entries(goalComparison).map(([nutrient, data]) => (
                  <Text key={nutrient}>
                    {nutrient.toUpperCase()}: {data.consumed}/{data.goal} — {data.status} ({data.remaining} remaining)
                  </Text>
                ))}
              </>
            )}

            <Text style={[styles.label, { marginTop: 8 }]}>
              Health Score: {healthScore !== null ? `${healthScore}/100` : "—"}
            </Text>

            <View style={{ marginTop: 8 }}>
              <Button title="Save meal to device" onPress={handleSaveMeal} />
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.label}>Weekly Summary (from stored meals)</Text>
          {weeklySummary.message ? (
            <Text style={styles.small}>{weeklySummary.message}</Text>
          ) : (
            <>
              <Text>Days logged this week: {weeklySummary.daysLogged}</Text>
              <Text>Weekly totals (all meals): Calories {weeklySummary.weeklyTotals.calories.toFixed(0)}</Text>
              <Text>Daily averages (per day): Calories {weeklySummary.avg.calories}</Text>
              <Button title="Refresh saved meals" onPress={async () => setSavedMeals(await getAllSavedMeals())} />
            </>
          )}

          <View style={{ marginTop: 8 }}>
            <Button title="Clear stored meals (dev)" color="#cc4444" onPress={handleClearStoredMeals} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Saved Meals (most recent)</Text>
          {savedMeals.length === 0 ? (
            <Text style={styles.small}>No saved meals</Text>
          ) : (
            savedMeals.slice(0, 8).map((m) => (
              <View key={m.id} style={styles.saved}>
                <Text style={{ fontWeight: "600" }}>{new Date(m.date).toLocaleString()}</Text>
                <Text>
                  Totals — Cal: {m.totals.calories}, P: {m.totals.protein}, C: {m.totals.carbs}, F: {m.totals.fat}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: 16, paddingBottom: 60 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  section: { marginBottom: 16, paddingBottom: 8, borderBottomWidth: 0.5, borderColor: "#ddd" },
  label: { fontWeight: "600", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 8, borderRadius: 6, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center" },
  modeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  modeBtn: { padding: 8, borderRadius: 6, borderWidth: 1, borderColor: "#aaa", marginRight: 8, marginBottom: 6 },
  modeBtnActive: { backgroundColor: "#e0f2ff", borderColor: "#4aa3ff" },
  modeBtnText: { fontSize: 12 },
  small: { color: "#444", fontSize: 12 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  remove: { color: "#cc0000" },
  warning: { color: "#b34747", fontWeight: "600" },
  saved: { paddingVertical: 6 },
});
