/**
 * Cron job to award reward points for started gym sessions and court reservations
 * Run this every 15 minutes to check for started sessions
 */

import * as rewardPointsService from '../services/rewardPointsService.js';

/**
 * Main cron job function
 * Awards points for gym sessions and court reservations that have started
 */
export const awardPointsForStartedSessions = async () => {
  try {
    console.log('[Reward Points Cron] Starting to award points for started sessions...');
    
    const results = await rewardPointsService.awardPointsForAllStartedSessions();
    
    console.log('[Reward Points Cron] Completed successfully:');
    console.log(`  - Gym sessions: ${results.gym.sessionsProcessed} processed, ${results.gym.usersAwarded} users awarded ${results.gym.totalAwarded} points`);
    console.log(`  - Court reservations: ${results.courts.reservationsProcessed} processed, ${results.courts.usersAwarded} users awarded ${results.courts.totalAwarded} points`);
    console.log(`  - Total: ${results.totalUsersAwarded} users awarded ${results.totalPointsAwarded} points`);
    
    return results;
  } catch (error) {
    console.error('[Reward Points Cron] Error awarding points:', error);
    throw error;
  }
};

// If running this file directly (for testing)
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('Running reward points cron job manually...');
  
  // Import database connection
  import('../config/database.js').then(async (dbModule) => {
    await dbModule.default();
    
    try {
      const results = await awardPointsForStartedSessions();
      console.log('\nResults:', JSON.stringify(results, null, 2));
      process.exit(0);
    } catch (error) {
      console.error('Error:', error);
      process.exit(1);
    }
  });
}

export default awardPointsForStartedSessions;
