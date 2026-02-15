import Poll from '../models/Poll.js';
import BoothApplication from '../models/BoothApplication.js';
import Vote from '../models/Vote.js';
import mongoose from 'mongoose';

/**
 * Get all polls with filtering, pagination, and role-based access
 * EventOffice sees all polls
 * Others see only active polls where their role is in allowedVoters
 * 
 * @param {Object} filters - Query filters (status, createdBy, dates, search, etc.)
 * @param {Object} user - Current user object
 * @returns {Promise<Object>} Polls with metadata and vote information
 */
export const getAllPolls = async (filters, user) => {
  const {
    page = 1,
    limit = 10,
    status,
    createdBy,
    votingStartFrom,
    votingStartTo,
    votingEndFrom,
    votingEndTo,
    eventStartFrom,
    eventStartTo,
    eventEndFrom,
    eventEndTo,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = filters;

  // Build query based on user role
  const query = {};

  // Role-based access control
  if (user.role !== 'EventOffice') {
    // Non-EventOffice users only see active polls where they're allowed to vote
    query.status = 'active';
    query.allowedVoters = { $in: [user.role] };
  } else {
    // EventOffice can apply status filter if provided
    if (status) {
      query.status = status;
    }
  }

  // Apply filters
  if (createdBy) {
    query.createdBy = createdBy;
  }

  // Voting period date filters
  if (votingStartFrom || votingStartTo) {
    query['votingPeriod.startDate'] = {};
    if (votingStartFrom) query['votingPeriod.startDate'].$gte = new Date(votingStartFrom);
    if (votingStartTo) query['votingPeriod.startDate'].$lte = new Date(votingStartTo);
  }

  if (votingEndFrom || votingEndTo) {
    query['votingPeriod.endDate'] = {};
    if (votingEndFrom) query['votingPeriod.endDate'].$gte = new Date(votingEndFrom);
    if (votingEndTo) query['votingPeriod.endDate'].$lte = new Date(votingEndTo);
  }

  // Event duration date filters
  if (eventStartFrom || eventStartTo) {
    query['eventDuration.startDate'] = {};
    if (eventStartFrom) query['eventDuration.startDate'].$gte = new Date(eventStartFrom);
    if (eventStartTo) query['eventDuration.startDate'].$lte = new Date(eventStartTo);
  }

  if (eventEndFrom || eventEndTo) {
    query['eventDuration.endDate'] = {};
    if (eventEndFrom) query['eventDuration.endDate'].$gte = new Date(eventEndFrom);
    if (eventEndTo) query['eventDuration.endDate'].$lte = new Date(eventEndTo);
  }

  // Search by title
  if (search) {
    query.title = { $regex: search, $options: 'i' };
  }

  // Calculate pagination
  const skip = (page - 1) * limit;

  // Sort order
  const sort = {};
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

  // Execute query with pagination
  const [polls, total] = await Promise.all([
    Poll.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'options',
        select: 'vendor boothCode boothSize status submittedAt',
        populate: {
          path: 'vendor',
          select: 'CompanyName firstName lastName email'
        }
      })
      .populate('createdBy', 'firstName lastName email role')
      .lean(),
    Poll.countDocuments(query)
  ]);

  // If there are no polls, return early
  if (polls.length === 0) {
    return {
      polls: [],
      pagination: { page, limit, total, pages: 0 }
    };
  }

  // 1. Get all poll IDs from the current page
  const pollIds = polls.map(p => p._id);

  // 2. Fetch ALL vote counts for these polls in ONE aggregate query
  const voteCounts = await Vote.aggregate([
    { $match: { poll: { $in: pollIds } } },
    { $group: { 
        _id: { poll: '$poll', option: '$votedForApplication' }, 
        count: { $sum: 1 } 
      }
    }
  ]);

  // 3. Create a fast-lookup map for vote counts
  //    Structure: { "pollId_optionId": count }
  const voteCountMap = new Map();
  voteCounts.forEach(vc => {
    const key = `${vc._id.poll.toString()}_${vc._id.option.toString()}`;
    voteCountMap.set(key, vc.count);
  });

  // 4. Fetch the current user's votes for all these polls in ONE find query
  //    (Only if not EventOffice)
  let userVoteMap = new Map();
  if (user.role !== 'EventOffice') {
    const userVotes = await Vote.find({ 
      poll: { $in: pollIds }, 
      user: user._id 
    }).lean();
    
    // Create a fast-lookup map: { "pollId": votedForOptionId }
    userVotes.forEach(vote => {
      userVoteMap.set(vote.poll.toString(), vote.votedForApplication);
    });
  }

  // 5. Now, map the polls SYNCHRONOUSLY (no 'async' or 'await')
  const pollsWithVoteInfo = polls.map((poll) => {
    let totalVotes = 0;

    // Add vote counts to each option
    const optionsWithVotes = poll.options.map(option => {
      const key = `${poll._id.toString()}_${option._id.toString()}`;
      const voteCount = voteCountMap.get(key) || 0;
      totalVotes += voteCount;
      
      return {
        ...option,
        voteCount: voteCount
      };
    });

    // Build response object
    const pollWithInfo = {
      ...poll,
      options: optionsWithVotes,
      totalVotes
    };

    // Add user-specific info
    if (user.role !== 'EventOffice') {
      const userVotedFor = userVoteMap.get(poll._id.toString());
      pollWithInfo.userVoted = !!userVotedFor;
      pollWithInfo.userVotedFor = userVotedFor || null;
    }

    // Include results cache only for closed polls
    if (poll.status === 'closed' && poll.resultsCache?.length > 0) {
      pollWithInfo.results = poll.resultsCache;
    }

    return pollWithInfo;
  });

  return {
    polls: pollsWithVoteInfo,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

/**
 * Creates a new poll
 * Validates that all vendor applications exist and have 'pending' status
 * 
 * @param {Object} pollData - Poll data including options (vendor application IDs)
 * @param {String} userId - ID of the user creating the poll (EventOffice)
 * @returns {Promise<Object>} The created poll populated with vendor application details
 * @throws {Error} If validation fails or vendor applications are invalid
 */
export const createPoll = async (pollData, userId) => {
  const { options, ...restData } = pollData;

  // Validate that all option IDs are valid MongoDB ObjectIds
  const validIds = options.every(id => mongoose.Types.ObjectId.isValid(id));
  if (!validIds) {
    throw new Error('One or more vendor application IDs are invalid');
  }

  // Fetch all the vendor applications
  const applications = await BoothApplication.find({
    _id: { $in: options }
  }).select('_id status vendor');

  // Check if all applications exist
  if (applications.length !== options.length) {
    const foundIds = applications.map(app => app._id.toString());
    const missingIds = options.filter(id => !foundIds.includes(id));
    throw new Error(`Vendor applications not found: ${missingIds.join(', ')}`);
  }

  // Check if all applications have 'pending' status
  const nonPendingApps = applications.filter(app => app.status !== 'pending');
  if (nonPendingApps.length > 0) {
    const nonPendingIds = nonPendingApps.map(app => `${app._id} (${app.status})`);
    throw new Error(`All vendor applications must have 'pending' status. Found: ${nonPendingIds.join(', ')}`);
  }

  // Create the poll
  const poll = new Poll({
    ...restData,
    options,
    createdBy: userId,
    status: restData.status || 'draft' // Default to 'draft' if not provided
  });

  await poll.save();

  // Populate the vendor application details before returning
  await poll.populate({
    path: 'options',
    select: 'vendor boothCode boothSize status submittedAt',
    populate: {
      path: 'vendor',
      select: 'CompanyName firstName lastName email'
    }
  });

  await poll.populate('createdBy', 'firstName lastName email role');

  return poll;
};

/**
 * Find a poll by ID
 * @param {String} pollId - Poll ID
 * @returns {Promise<Object|null>} The poll or null if not found
 */
export const findPollById = async (pollId) => {
  return await Poll.findById(pollId)
    .populate({
      path: 'options',
      select: 'vendor boothCode boothSize status submittedAt',
      populate: {
        path: 'vendor',
        select: 'CompanyName firstName lastName email'
      }
    })
    .populate('createdBy', 'firstName lastName email role');
};

/**
 * Soft deletes a poll and all its associated votes
 * Can delete polls in any status and with any number of votes
 * 
 * @param {String} pollId - Poll ID to delete
 * @returns {Promise<Object>} Success message and deleted poll info
 * @throws {Error} If poll not found or already deleted
 */
export const deletePoll = async (pollId) => {
  // Validate poll ID
  if (!mongoose.Types.ObjectId.isValid(pollId)) {
    throw new Error('Invalid poll ID format');
  }

  // Fetch the poll (excluding already soft-deleted polls)
  const poll = await Poll.findById(pollId);
  if (!poll) {
    throw new Error('Poll not found');
  }

  // Check if already deleted
  if (poll.isDeleted()) {
    throw new Error('Poll is already deleted');
  }

  // Soft delete the poll
  await poll.softDelete();

  // Delete all votes associated with this poll (cascade delete)
  await Vote.deleteMany({ poll: pollId });

  return {
    message: 'Poll deleted successfully',
    deletedPoll: {
      id: poll._id,
      title: poll.title,
      status: poll.status,
      deletedAt: poll.deletedAt
    }
  };
};

/**
 * Updates an existing poll
 * Validates status transitions and vote restrictions
 * Automatically caches results when closing a poll
 * 
 * @param {String} pollId - Poll ID to update
 * @param {Object} updateData - Fields to update
 * @returns {Promise<Object>} The updated poll
 * @throws {Error} If validation fails or invalid state transition
 */
export const updatePoll = async (pollId, updateData) => {
  // Validate poll ID
  if (!mongoose.Types.ObjectId.isValid(pollId)) {
    throw new Error('Invalid poll ID format');
  }

  // Fetch the existing poll
  const poll = await Poll.findById(pollId);
  if (!poll) {
    throw new Error('Poll not found');
  }

  // Check if poll is closed - closed polls cannot be modified
  if (poll.status === 'closed') {
    throw new Error('Closed polls cannot be modified');
  }

  // Check if votes have been cast
  const voteCount = await Vote.countDocuments({ poll: pollId });
  const hasVotes = voteCount > 0;

  // If votes exist, prevent changing options and allowedVoters
  if (hasVotes) {
    if (updateData.options) {
      throw new Error('Cannot change poll options after votes have been cast');
    }
    if (updateData.allowedVoters) {
      throw new Error('Cannot change allowed voters after votes have been cast');
    }
  }

  // Validate status transitions
  if (updateData.status && updateData.status !== poll.status) {
    const validTransitions = {
      'draft': ['active', 'closed'],
      'active': ['closed'],
      'closed': [] // Closed polls cannot transition to any other status
    };

    const allowedStatuses = validTransitions[poll.status];
    if (!allowedStatuses.includes(updateData.status)) {
      throw new Error(`Invalid status transition: ${poll.status} → ${updateData.status}. Allowed: ${poll.status} → ${allowedStatuses.join(', ')}`);
    }
  }

  // Validate options if provided
  if (updateData.options) {
    const { options } = updateData;

    // Validate that all option IDs are valid MongoDB ObjectIds
    const validIds = options.every(id => mongoose.Types.ObjectId.isValid(id));
    if (!validIds) {
      throw new Error('One or more vendor application IDs are invalid');
    }

    // Fetch all the vendor applications
    const applications = await BoothApplication.find({
      _id: { $in: options }
    }).select('_id status');

    // Check if all applications exist
    if (applications.length !== options.length) {
      const foundIds = applications.map(app => app._id.toString());
      const missingIds = options.filter(id => !foundIds.includes(id));
      throw new Error(`Vendor applications not found: ${missingIds.join(', ')}`);
    }

    // Check if all applications have 'pending' status
    const nonPendingApps = applications.filter(app => app.status !== 'pending');
    if (nonPendingApps.length > 0) {
      const nonPendingIds = nonPendingApps.map(app => `${app._id} (${app.status})`);
      throw new Error(`All vendor applications must have 'pending' status. Found: ${nonPendingIds.join(', ')}`);
    }
  }

  // If closing the poll, cache the results
  if (updateData.status === 'closed') {
    const voteCounts = await Vote.aggregate([
      { $match: { poll: poll._id } },
      { $group: { _id: '$votedForApplication', count: { $sum: 1 } } }
    ]);

    updateData.resultsCache = voteCounts.map(vc => ({
      application: vc._id,
      voteCount: vc.count
    }));
  }

  // Update the poll
  Object.assign(poll, updateData);
  await poll.save();

  // Populate the updated poll before returning
  await poll.populate({
    path: 'options',
    select: 'vendor boothCode boothSize status submittedAt',
    populate: {
      path: 'vendor',
      select: 'CompanyName firstName lastName email'
    }
  });

  await poll.populate('createdBy', 'firstName lastName email role');

  return poll;
};
