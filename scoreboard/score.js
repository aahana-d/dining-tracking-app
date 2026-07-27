// weeklyLeaderboard.js
// Ranks users by how well they hit their nutrition goals over a week

import mysql from "mysql2/promise"; // MySQL library

// database connection settings
const dbConfig = { 
  host: "localhost",
  user: "your_user",
  password: "your_password",
  database: "nutrition_app"
};

function calculateHealthScore(totals, goals) { // Calculates health score based on totals vs goals
  const ratios = {
    calories: totals.calories / goals.calories,
    protein: totals.protein / goals.protein,
    carbs: totals.carbs / goals.carbs,
    fat: totals.fat / goals.fat
  };

  let penalty = 0; // penalty for deviating from goals
  for (const key of Object.keys(ratios)) { // each nutrient equally weighted
    penalty += Math.abs(1 - ratios[key]) * 25;
  }

  const score = Math.max(0, 100 - penalty); // final score can’t be negative
  return Number(score.toFixed(1));
}

async function getUsers(connection) { // Fetch all users
  const [rows] = await connection.execute(
    "SELECT id, name FROM users"
  );
  return rows;
}

async function getWeeklyTotals(connection, userId) { // Fetch weekly totals for a user
  
  try {
    const [rows] = await connection.execute(
    `
    SELECT
      SUM(calories) AS calories,
      SUM(protein)  AS protein,
      SUM(carbs)    AS carbs,
      SUM(fat)      AS fat
    FROM meals
    WHERE user_id = ?
    AND date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
    `,
    [userId]
  );
} catch (error) {
  console.error("Error fetching weekly totals:", error);
  throw error;
}

  return rows[0];
}

async function getUserGoals(connection, userId) { // Fetch user nutrition goals
  try {
    const [rows] = await connection.execute(
    `
    SELECT calories, protein, carbs, fat
    FROM user_goals
    WHERE user_id = ?
    `,
    [userId]
  );

  return rows[0];
} catch (error) {
  console.error("Error fetching user goals:", error);
  throw error;
  }
}

async function rankAllUsers() { // Rank all users
  const connection = await mysql.createConnection(dbConfig);

  const users = await getUsers(connection); // get all users
  const leaderboard = [];

  for (const user of users) { // calculate each user’s score
    const totals = await getWeeklyTotals(connection, user.id);
    const goals  = await getUserGoals(connection, user.id);

    if (!totals || !goals) continue; // skip if missing data

    const score = calculateHealthScore(totals, { // calculate score
      calories: goals.calories * 7,
      protein: goals.protein * 7,
      carbs: goals.carbs * 7,
      fat: goals.fat * 7
    });

    leaderboard.push({ // add to leaderboard
      userId: user.id,
      name: user.name,
      score
    });
  }

  leaderboard.sort((a, b) => b.score - a.score); // sort leaderboard by score

  await connection.end(); // close connection
  return leaderboard;
}

async function rankFriendGroup(userId) { // Rank a user's friend group
  const connection = await mysql.createConnection(dbConfig); // connect to database

  // get friends of the user
  const [friends] = await connection.execute(`
    SELECT u.id, u.name
    FROM friendships f
    JOIN users u ON f.friend_id = u.id
    WHERE f.user_id = ?
  `, [userId]);

  const leaderboard = [];

  for (const friend of friends) { // calculate each friend’s score
    const totals = await getWeeklyTotals(connection, friend.id);
    const goals  = await getUserGoals(connection, friend.id);

    if (!totals || !goals) continue; // skip if missing data

    const score = calculateHealthScore(totals, { // calculate score
      calories: goals.calories * 7,
      protein: goals.protein * 7,
      carbs: goals.carbs * 7,
      fat: goals.fat * 7
    });

    leaderboard.push({ // add to leaderboard
      userId: friend.id,
      name: friend.name,
      score
    });
  }

  leaderboard.sort((a, b) => b.score - a.score); // sort leaderboard by score
  await connection.end();
  return leaderboard;
}

async function main() {
  console.log("Weekly Leaderboard");
  const global = await rankAllUsers(); // rank all users
  global.forEach((u, i) => { // display global leaderboard
    console.log(`${i + 1}. ${u.name} - ${u.score}`);
  });

  console.log("\nFriend Leaderboard");
  const friends = await rankFriendGroup(1); // rank friends of user with ID 1
  friends.forEach((u, i) => {
    console.log(`${i + 1}. ${u.name} - ${u.score}`); // display friend leaderboard
  });
}

main();
