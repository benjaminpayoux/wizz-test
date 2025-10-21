const axios = require("axios");

const IOS_GAMES_URL =
  'https://wizz-technical-test-dev.s3.eu-west-3.amazonaws.com/ios.top100.json';
const ANDROID_GAMES_URL =
  'https://wizz-technical-test-dev.s3.eu-west-3.amazonaws.com/android.top100.json';

const getTop100Games = async (url, platform) => {
  const response = await axios.get(url);

  let games = response.data
    .flat()
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 100);

  // Some games have unicode characters in the name, we should handle them
  games = games.map((game) => ({
    publisherId: game.publisher_id || '',
    name: game.humanized_name || '',
    platform,
    storeId: game.appId || '',
    bundleId: game.bundle_id || '',
    appVersion: game.version || '',
    isPublished: game.release_date !== undefined,
  }));

  return games;
};

const populateGames = async (db) => {
  try {
    const [iosGames, androidGames] = await Promise.all([
      getTop100Games(IOS_GAMES_URL, 'ios'),
      getTop100Games(ANDROID_GAMES_URL, 'android'),
    ]);

    // Here, we should manage duplicates
    const allGames = [...iosGames, ...androidGames];
    await db.Game.bulkCreate(allGames);

    return {
      success: true,
      message: `Successfully populated ${allGames.length} games`,
      count: allGames.length,
      iosCount: iosGames.length,
      androidCount: androidGames.length,
    };
  } catch (error) {
    throw new Error(`Failed to populate games: ${error.message}`);
  }
};

module.exports = {
  populateGames,
};
