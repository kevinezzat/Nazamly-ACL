import UsheringForm from '../models/UsheringForm.js';
import UsheringApplication from '../models/UsheringApplication.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import { ROLES } from '../constants/roles.js';
import * as rewardPointsService from './rewardPointsService.js';
import * as notificationService from './notificationService.js';
import { getSocketIO } from '../socket/index.js';

/**
 * Create a new ushering form
 * @param {Object} data - Form data
 * @param {String} creatorId - ID of the Event Office user creating the form
 * @returns {Promise<Object>} Created ushering form
 */
export const createUsheringForm = async (data, creatorId) => {
  // Validate that the event exists and is published
  const event = await Event.findById(data.event);
  if (!event) {
    throw new Error('Event not found');
  }
  if (event.isDeleted()) {
    throw new Error('Cannot create ushering form for a deleted event');
  }

  // Check that the event is published
  if (event.status !== 'Published') {
    throw new Error('Cannot create ushering form for an event that is not published');
  }

  // Check that the event has not started yet
  const now = new Date();
  if (event.startDate && new Date(event.startDate) <= now) {
    throw new Error('Cannot create ushering form for an event that has already started');
  }

  // Check that the signup deadline is before the event start date
  const signupDeadline = new Date(data.signupDeadline);
  const eventStartDate = new Date(event.startDate);
  if (signupDeadline >= eventStartDate) {
    throw new Error('Signup deadline must be before the event start date');
  }

  // Create the form
  const usheringForm = new UsheringForm({
    event: data.event,
    neededUshersNumber: data.neededUshersNumber,
    teams: data.teams,
    compensation: data.compensation,
    signupDeadline: data.signupDeadline,
    createdBy: creatorId
  });

  await usheringForm.save();
  
  // Populate event details before returning
  await usheringForm.populate('event', 'name type startDate location');
  
  return usheringForm;
};

/**
 * Get all ushering forms for Event Office with filters
 * @param {Object} filters - Query filters (event, status, upcoming)
 * @returns {Promise<Array>} Array of ushering forms with event details and application counts
 */
export const getAllUsheringFormsForEventOffice = async (filters = {}) => {
  const query = {};

  // Filter by event
  if (filters.event) {
    query.event = filters.event;
  }

  // Filter by signup status
  if (filters.status === 'open') {
    query.isSignupOpen = true;
  } else if (filters.status === 'closed') {
    query.isSignupOpen = false;
  }

  // Filter by upcoming (deadline hasn't passed)
  if (filters.upcoming === true || filters.upcoming === 'true') {
    query.signupDeadline = { $gte: new Date() };
  }

  const forms = await UsheringForm.find(query)
    .populate('event', 'name type startDate endDate location')
    .populate('createdBy', 'adminName email')
    .sort({ createdAt: -1 })
    .lean();

  // Aggregate application counts for each form
  const formIds = forms.map(f => f._id);
  
  const applicationCounts = await UsheringApplication.aggregate([
    {
      $match: {
        usheringForm: { $in: formIds },
        deletedAt: null,
        status: 'Active'
      }
    },
    {
      $group: {
        _id: '$usheringForm',
        totalApplications: { $sum: 1 }
      }
    }
  ]);

  // Create a map of formId -> count
  const countMap = {};
  applicationCounts.forEach(item => {
    countMap[item._id.toString()] = item.totalApplications;
  });

  // Add totalApplications field to each form
  const formsWithCounts = forms.map(form => ({
    ...form,
    totalApplications: countMap[form._id.toString()] || 0,
    applicationCount: countMap[form._id.toString()] || 0 // Support both field names for frontend compatibility
  }));

  return formsWithCounts;
};

/**
 * Get all ushering forms for students with signedUp flag
 * @param {String} studentId - ID of the student
 * @param {Object} filters - Query filters
 * @returns {Promise<Array>} Array of ushering forms with signedUp flag and application counts
 */
export const getAllUsheringFormsForStudent = async (studentId, filters = {}) => {
  const query = {};

  // Filter by event
  if (filters.event) {
    query.event = filters.event;
  }

  // Filter by signup status - default to open only for students
  if (filters.status === 'open') {
    query.isSignupOpen = true;
  } else if (filters.status === 'closed') {
    query.isSignupOpen = false;
  } else {
    // Default: only show open forms to students
    query.isSignupOpen = true;
  }

  // Filter by upcoming (deadline hasn't passed)
  if (filters.upcoming === true || filters.upcoming === 'true') {
    query.signupDeadline = { $gte: new Date() };
  }

  const forms = await UsheringForm.find(query)
    .populate('event', 'name type startDate endDate location')
    .sort({ createdAt: -1 })
    .lean();

  // Get all application IDs for this student
  const formIds = forms.map(f => f._id);
  const applications = await UsheringApplication.find({
    usheringForm: { $in: formIds },
    student: studentId,
    status: 'Active'
  }).select('usheringForm').lean();

  const appliedFormIds = new Set(applications.map(app => app.usheringForm.toString()));

  // Aggregate application counts for each form
  const applicationCounts = await UsheringApplication.aggregate([
    {
      $match: {
        usheringForm: { $in: formIds },
        deletedAt: null,
        status: 'Active'
      }
    },
    {
      $group: {
        _id: '$usheringForm',
        totalApplications: { $sum: 1 }
      }
    }
  ]);

  // Create a map of formId -> count
  const countMap = {};
  applicationCounts.forEach(item => {
    countMap[item._id.toString()] = item.totalApplications;
  });

  // Add signedUp flag and application counts to each form
  const formsWithSignedUpFlag = forms.map(form => ({
    ...form,
    signedUp: appliedFormIds.has(form._id.toString()),
    totalApplications: countMap[form._id.toString()] || 0,
    applicationCount: countMap[form._id.toString()] || 0 // Support both field names for frontend compatibility
  }));

  return formsWithSignedUpFlag;
};

/**
 * Get a single ushering form by ID
 * @param {String} formId - Form ID
 * @returns {Promise<Object>} Ushering form with event details
 */
export const getUsheringFormById = async (formId) => {
  const form = await UsheringForm.findById(formId)
    .populate('event', 'name type startDate endDate location')
    .populate('createdBy', 'adminName email');

  if (!form) {
    throw new Error('Ushering form not found');
  }

  return form;
};

/**
 * Get ushering form details for student (for signup page)
 * @param {String} formId - Form ID
 * @param {String} studentId - Student ID
 * @returns {Promise<Object>} Form details with hasSignedUp flag
 */
export const getUsheringFormForStudent = async (formId, studentId) => {
  const form = await UsheringForm.findById(formId)
    .populate('event', 'name type startDate endDate location')
    .lean();

  if (!form) {
    throw new Error('Ushering form not found');
  }

  // Students cannot view forms with closed signups
  if (!form.isSignupOpen) {
    throw new Error('This ushering form is not accepting signups');
  }

  // Check if student has already signed up
  const existingApplication = await UsheringApplication.findOne({
    usheringForm: formId,
    student: studentId,
    status: 'Active'
  }).lean();

  return {
    ...form,
    hasSignedUp: !!existingApplication,
    selectedTeam: existingApplication?.selectedTeam || null
  };
};

/**
 * Toggle signup status for a form
 * @param {String} formId - Form ID
 * @param {Boolean} isOpen - New signup status
 * @returns {Promise<Object>} Updated form
 */
export const toggleSignupStatus = async (formId, isOpen) => {
  const form = await UsheringForm.findById(formId);

  if (!form) {
    throw new Error('Ushering form not found');
  }

  form.isSignupOpen = isOpen;
  await form.save();

  await form.populate('event', 'name type startDate endDate location');
  
  return form;
};

/**
 * Student applies for ushering position
 * @param {String} formId - Form ID
 * @param {String} studentId - Student user ID
 * @param {Object} applicationData - Application data from student
 * @returns {Promise<Object>} Created application and flag if capacity reached
 */
export const studentSignup = async (formId, studentId, applicationData) => {
  const form = await UsheringForm.findById(formId).populate('event', 'name type startDate location');

  if (!form) {
    throw new Error('Ushering form not found');
  }

  // Check if signup is open
  if (!form.isSignupOpen) {
    throw new Error('Signups are currently closed for this ushering form');
  }

  // Check if deadline has passed
  if (new Date() > new Date(form.signupDeadline)) {
    throw new Error('Signup deadline has passed');
  }

  // Verify student role
  const student = await User.findById(studentId);
  if (!student || student.role !== ROLES.STUDENT) {
    throw new Error('Only students can apply for ushering positions');
  }

  // Check if student already has an active application
  const existingApplication = await UsheringApplication.findOne({
    usheringForm: formId,
    student: studentId,
    status: 'Active'
  });

  if (existingApplication) {
    throw new Error('You have already applied for this ushering form');
  }

  // Verify selected team exists in the form
  const teamExists = form.teams.some(team => team.name === applicationData.selectedTeam);
  if (!teamExists) {
    throw new Error('Selected team does not exist in this ushering form');
  }

  // Check current capacity
  const activeApplicationsCount = await UsheringApplication.countDocuments({
    usheringForm: formId,
    status: 'Active'
  });

  if (activeApplicationsCount >= form.neededUshersNumber) {
    throw new Error('This ushering form has reached maximum capacity');
  }

  // Check if student has a cancelled application - if so, update it instead of creating new
  const cancelledApplication = await UsheringApplication.findOne({
    usheringForm: formId,
    student: studentId,
    status: 'Cancelled'
  });

  let application;
  
  if (cancelledApplication) {
    // Update the cancelled application
    cancelledApplication.studentData = {
      firstName: applicationData.firstName,
      lastName: applicationData.lastName,
      email: applicationData.email,
      phoneNumber: applicationData.phoneNumber,
      emergencyContact: applicationData.emergencyContact
    };
    cancelledApplication.selectedTeam = applicationData.selectedTeam;
    cancelledApplication.status = 'Active';
    cancelledApplication.appliedAt = new Date();
    cancelledApplication.cancelledAt = null;
    
    application = await cancelledApplication.save();
  } else {
    // Create a new application
    application = new UsheringApplication({
      usheringForm: formId,
      student: studentId,
      studentData: {
        firstName: applicationData.firstName,
        lastName: applicationData.lastName,
        email: applicationData.email,
        phoneNumber: applicationData.phoneNumber,
        emergencyContact: applicationData.emergencyContact
      },
      selectedTeam: applicationData.selectedTeam
    });

    await application.save();
  }
  await application.populate('student', 'firstName lastName email universityId');

  // Award points for ushering registration
  try {
    const pointsResult = await rewardPointsService.awardPointsForUshering(
      studentId,
      application._id.toString(),
      form.event.name
    );
    
    // Send notification about points earned
    if (pointsResult.awarded) {
      await notificationService.notifyUserOfPointsAwarded(
        studentId,
        pointsResult.pointsEarned,
        form.event.name,
        'ushering'
      );
      
      // Emit socket event for real-time update
      const io = getSocketIO();
      io.to(studentId.toString()).emit('rewardPointsUpdate', {
        points: pointsResult.points,
        tier: pointsResult.tier
      });
    }
  } catch (pointsError) {
    console.error('Error awarding points for ushering:', pointsError);
    // Don't fail the application if points fail
  }

  // Check if capacity is now reached
  const newActiveCount = activeApplicationsCount + 1;
  let capacityReached = false;

  if (newActiveCount >= form.neededUshersNumber) {
    // Auto-close signups
    form.isSignupOpen = false;
    await form.save();
    capacityReached = true;
  }

  // Get the selected team's calendar link
  const selectedTeamData = form.teams.find(team => team.name === applicationData.selectedTeam);

  return {
    application,
    capacityReached,
    form,
    calendarLink: selectedTeamData.calendarLink
  };
};

/**
 * Cancel a student's ushering application
 * @param {String} formId - Form ID
 * @param {String} studentId - Student user ID
 * @returns {Promise<Object>} Cancelled application and form data
 */
export const cancelUsheringApplication = async (formId, studentId) => {
  const application = await UsheringApplication.findOne({
    usheringForm: formId,
    student: studentId,
    status: 'Active'
  }).populate('usheringForm');

  if (!application) {
    throw new Error('Active application not found');
  }

  await application.cancel();

  await application.populate('student', 'firstName lastName email universityId');

  // Deduct points for cancellation
  try {
    await rewardPointsService.deductPoints(
      studentId,
      50, // Same amount that was awarded
      {
        category: 'ushering_cancellation',
        description: `Cancelled ushering application for ${application.usheringForm.event.name}`,
        relatedUsheringApplication: application._id.toString()
      }
    );
    
    // Send notification about points deducted
    await notificationService.notifyUserOfPointsDeducted(
      studentId,
      50,
      application.usheringForm.event.name,
      'ushering'
    );
    
    // Emit socket event for real-time update
    const io = getSocketIO();
    io.to(studentId.toString()).emit('notification', {
      type: 'points_deducted',
      points: 50,
      message: `50 points deducted for cancelling your ushering application`
    });
  } catch (pointsError) {
    console.error('Error deducting points for ushering cancellation:', pointsError);
    // Don't fail the cancellation if points fail
  }

  return {
    application,
    form: application.usheringForm
  };
};

/**
 * Get statistics for an ushering form
 * @param {String} formId - Form ID
 * @returns {Promise<Object>} Statistics object
 */
export const getFormStatistics = async (formId) => {
  const form = await UsheringForm.findById(formId);

  if (!form) {
    throw new Error('Ushering form not found');
  }

  // Get all applications
  const applications = await UsheringApplication.find({
    usheringForm: formId
  });

  const totalApplications = applications.length;
  const activeApplications = applications.filter(app => app.status === 'Active').length;
  const cancelledApplications = applications.filter(app => app.status === 'Cancelled').length;

  // Count per team
  const perTeamCounts = {};
  form.teams.forEach(team => {
    perTeamCounts[team.name] = {
      active: 0,
      cancelled: 0,
      total: 0
    };
  });

  applications.forEach(app => {
    if (perTeamCounts[app.selectedTeam]) {
      perTeamCounts[app.selectedTeam].total++;
      if (app.status === 'Active') {
        perTeamCounts[app.selectedTeam].active++;
      } else {
        perTeamCounts[app.selectedTeam].cancelled++;
      }
    }
  });

  const capacityRemaining = Math.max(0, form.neededUshersNumber - activeApplications);

  return {
    totalApplications,
    activeApplications,
    cancelledApplications,
    perTeamCounts,
    totalCapacity: form.neededUshersNumber,
    capacityRemaining,
    isFull: activeApplications >= form.neededUshersNumber
  };
};

/**
 * Get paginated applications for an ushering form
 * @param {String} formId - Form ID
 * @param {Object} options - Pagination and filter options
 * @returns {Promise<Object>} Paginated applications
 */
export const getFormApplications = async (formId, options = {}) => {
  const {
    page = 1,
    limit = 20,
    status,
    team
  } = options;

  const form = await UsheringForm.findById(formId);
  if (!form) {
    throw new Error('Ushering form not found');
  }

  const query = { 
    usheringForm: formId,
    deletedAt: null  // Exclude soft-deleted applications
  };

  // Filter by status
  if (status) {
    query.status = status;
  }

  // Filter by team
  if (team) {
    query.selectedTeam = team;
  }

  const skip = (page - 1) * limit;

  const [applications, totalCount] = await Promise.all([
    UsheringApplication.find(query)
      .populate('student', 'firstName lastName email universityId')
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    UsheringApplication.countDocuments(query)
  ]);

  const totalPages = Math.ceil(totalCount / limit);

  return {
    applications,
    pagination: {
      currentPage: page,
      totalPages,
      totalCount,
      limit,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    }
  };
};

/**
 * Delete (soft delete) an ushering form
 * @param {String} formId - Form ID
 * @returns {Promise<Object>} Deleted form and list of affected students
 */
export const deleteUsheringForm = async (formId) => {
  const form = await UsheringForm.findById(formId).populate('event', 'name type startDate location');

  if (!form) {
    throw new Error('Ushering form not found');
  }

  // Get all active applications before deleting
  const activeApplications = await UsheringApplication.find({
    usheringForm: formId,
    status: 'Active'
  }).populate('student', 'firstName lastName email universityId');

  // Soft delete the form
  await form.softDelete();

  // Soft delete all applications associated with this form
  await UsheringApplication.updateMany(
    { usheringForm: formId },
    { $set: { deletedAt: new Date() } }
  );

  // Return form and affected students
  return {
    form,
    affectedStudents: activeApplications.map(app => ({
      studentId: app.student._id,
      studentData: app.studentData,
      teamName: app.selectedTeam
    }))
  };
};
