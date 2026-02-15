import Vote from '../models/Vote.js';
import Poll from '../models/Poll.js';
import mongoose from 'mongoose';

/**
 * Casts a vote or updates an existing vote
 * Validates poll status, voting period, user eligibility, and application validity
 * 
 * @param {String} pollId - Poll ID
 * @param {String} applicationId - BoothApplication ID to vote for
 * @param {Object} user - Current user object
 * @returns {Promise<Object>} The vote object with success message
 * @throws {Error} If validation fails
 */
export const castVote = async (pollId, applicationId, user) => {
  // Validate IDs
  if (!mongoose.Types.ObjectId.isValid(pollId)) {
    throw new Error('Invalid poll ID format');
  }
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw new Error('Invalid application ID format');
  }

  // Fetch the poll
  const poll = await Poll.findById(pollId);
  if (!poll) {
    throw new Error('Poll not found');
  }

  // Check if poll is active
  if (poll.status !== 'active') {
    throw new Error(`Cannot vote on ${poll.status} polls. Only active polls accept votes.`);
  }

  // Check if user's role is in allowedVoters
  if (!poll.allowedVoters.includes(user.role)) {
    throw new Error(`Your role (${user.role}) is not allowed to vote on this poll`);
  }

  // Check voting period if dates are set
  const now = new Date();
  if (poll.votingPeriod?.startDate && now < new Date(poll.votingPeriod.startDate)) {
    throw new Error('Voting has not started yet');
  }
  if (poll.votingPeriod?.endDate && now > new Date(poll.votingPeriod.endDate)) {
    throw new Error('Voting period has ended');
  }

  // Verify the application is one of the poll's options
  const applicationIdStr = applicationId.toString();
  const isValidOption = poll.options.some(opt => opt.toString() === applicationIdStr);
  if (!isValidOption) {
    throw new Error('The selected application is not a valid option for this poll');
  }

  // Check if user has already voted - if yes, update; if no, create
  let vote = await Vote.findOne({ poll: pollId, user: user._id });
  let isUpdate = false;

  if (vote) {
    // User is changing their vote
    isUpdate = true;
    vote.votedForApplication = applicationId;
    await vote.save();
  } else {
    // User is voting for the first time
    vote = new Vote({
      poll: pollId,
      user: user._id,
      votedForApplication: applicationId
    });
    await vote.save();
  }

  // Populate the vote with details
  await vote.populate('poll', 'title status');
  await vote.populate('votedForApplication', 'vendor boothCode boothSize');

  return {
    message: isUpdate ? 'Vote updated successfully' : 'Vote cast successfully',
    vote,
    isUpdate
  };
};
