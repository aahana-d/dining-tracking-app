// weeklyHealthRanking.js
// Ranks users by how well they achieved their weekly nutrition goals

import promptSync from "prompt-sync";
const prompt = promptSync({ sigint: true });

const users = []; // stores all users (you + friends)

// Calculates how close someone was to goals (0–100 score)
function calculateWeeklyScore(consumed, goals) {
  const ratios = {
    calories: consumed.calories / goals.calories,
    protein: consumed.protein / goals.protein,
    carbs: consumed.carbs / goals.carbs,
    fat: consumed.fat / goals.fat
  };

  let penalty = 0; // penalty for deviating from goals

  for (const key in ratios) {
    penalty += Math.abs(1 - ratios[key]) * 25; // each nutrient equally weighted
  }

  const score = Math.max(0, 100 - penalty); // final score can’t be negative
  return Number(score.toFixed(1));
}

// Sort users healthiest → least healthy
function rankUsers(users) {
  return users.sort((a, b) => b.score - a.score);
}

function getUserData(name) {
  console.log(`\nEntering data for: ${name}`); // prompt for user data

  const goals = {
    calories: Number(prompt("Weekly calorie goal: ")),
    protein: Number(prompt("Weekly protein goal (g): ")),
    carbs: Number(prompt("Weekly carb goal (g): ")),
    fat: Number(prompt("Weekly fat goal (g): "))
  };

  const consumed = {
    calories: Number(prompt("Calories consumed this week: ")),
    protein: Number(prompt("Protein consumed (g): ")),
    carbs: Number(prompt("Carbs consumed (g): ")),
    fat: Number(prompt("Fat consumed (g): "))
  };

  const score = calculateWeeklyScore(consumed, goals);

  return { name, goals, consumed, score };
}

// ---------- MAIN PROGRAM ----------

function main() {
  console.log("===== Weekly Health Ranking System =====");

  // Your data
  const yourName = prompt("\nEnter your name: ");
  users.push(getUserData(yourName));

  // Friends
  let addFriends = prompt("\nAdd friends? (yes/no): ").toLowerCase();

  while (addFriends === "yes") {
    const friendName = prompt("\nFriend's name: ");
    users.push(getUserData(friendName));
    addFriends = prompt("Add another friend? (yes/no): ").toLowerCase();
  }

  // Rank results
  const ranked = rankUsers(users);

  // Output results
  console.log("\nWEEKLY HEALTH RANKINGS");
  ranked.forEach((user, index) => {
    console.log(
      `${index + 1}. ${user.name} - Score: ${user.score}/100`
    );
  });
}

// Run program
main();
