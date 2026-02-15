import { 
  createUsheringFormSchema,
  toggleSignupSchema,
  studentSignupSchema,
  usheringFormIdParamSchema,
  getAllUsheringFormsSchema,
  getApplicationsSchema
} from '../validators/usheringValidator.js';
import {
  createUsheringForm,
  getAllUsheringFormsForEventOffice,
  getAllUsheringFormsForStudent,
  getUsheringFormById,
  getUsheringFormForStudent,
  toggleSignupStatus,
  studentSignup,
  cancelUsheringApplication,
  getFormStatistics,
  getFormApplications,
  deleteUsheringForm
} from '../services/usheringService.js';
import { sendUsheringSignupConfirmationEmail } from '../services/emailService.js';
import { 
  notifyEventOfficeOfApplicationCancellation,
  notifyEventOfficeOfCapacityReached,
  notifyStudentsOfUsheringFormDeletion
} from '../services/notificationService.js';
import { ROLES } from '../constants/roles.js';

/**
 * Create a new ushering form
 * POST /api/ushering
 * Role: Event Office only
 */
export const createUsheringFormHandler = async (req, res) => {
  try {
    // Validate request body
    const { error, value } = createUsheringFormSchema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    const userId = req.user._id?.toString() || req.user.id;

    // Create the ushering form
    const form = await createUsheringForm(value, userId);

    return res.status(201).json({
      message: 'Ushering form created successfully',
      data: form
    });

  } catch (err) {
    console.error('Create ushering form error:', err);
    
    if (err.message === 'Event not found' || err.message === 'Cannot create ushering form for a deleted event') {
      return res.status(404).json({ message: err.message });
    }

    if (
      err.message === 'Cannot create ushering form for an event that is not published' ||
      err.message === 'Cannot create ushering form for an event that has already started'
    ) {
      return res.status(400).json({ message: err.message });
    }

    return res.status(500).json({ 
      message: 'Server error while creating ushering form', 
      error: err.message 
    });
  }
};

/**
 * Get all ushering forms
 * GET /api/ushering
 * Role: Event Office, Student (different responses)
 */
export const getAllUsheringFormsHandler = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getAllUsheringFormsSchema.validate(req.query, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    const userRole = req.user.role;
    const userId = req.user._id?.toString() || req.user.id;

    let forms;

    // Different responses based on role
    if (userRole === ROLES.EVENT_OFFICE || userRole === ROLES.ADMIN) {
      forms = await getAllUsheringFormsForEventOffice(value);
    } else if (userRole === ROLES.STUDENT) {
      forms = await getAllUsheringFormsForStudent(userId, value);
    } else {
      return res.status(403).json({ 
        message: 'Access denied. Only Event Office and Students can view ushering forms' 
      });
    }

    return res.status(200).json({
      message: 'Ushering forms retrieved successfully',
      data: forms,
      total: forms.length
    });

  } catch (err) {
    console.error('Get ushering forms error:', err);
    return res.status(500).json({ 
      message: 'Server error while retrieving ushering forms', 
      error: err.message 
    });
  }
};

/**
 * Get ushering form details
 * GET /api/ushering/:formId
 * Role: Event Office (with statistics), Student (with hasSignedUp flag)
 */
export const getUsheringFormDetailsHandler = async (req, res) => {
  try {
    // Validate params
    const { error: paramError } = usheringFormIdParamSchema.validate(req.params);
    
    if (paramError) {
      return res.status(400).json({ 
        message: paramError.details[0].message
      });
    }

    const { formId } = req.params;
    const userRole = req.user.role;
    const userId = req.user._id?.toString() || req.user.id;

    // Different responses based on role
    if (userRole === ROLES.EVENT_OFFICE || userRole === ROLES.ADMIN) {
      // Event Office gets form with statistics
      const [form, statistics] = await Promise.all([
        getUsheringFormById(formId),
        getFormStatistics(formId)
      ]);

      return res.status(200).json({
        message: 'Ushering form details retrieved successfully',
        data: {
          form,
          statistics
        }
      });
    } else if (userRole === ROLES.STUDENT) {
      // Student gets form with hasSignedUp flag
      const form = await getUsheringFormForStudent(formId, userId);

      return res.status(200).json({
        message: 'Ushering form retrieved successfully',
        data: form
      });
    } else {
      return res.status(403).json({ 
        message: 'Access denied. Only Event Office and Students can view ushering form details' 
      });
    }

  } catch (err) {
    console.error('Get ushering form details error:', err);
    
    if (err.message === 'Ushering form not found') {
      return res.status(404).json({ message: err.message });
    }

    return res.status(500).json({ 
      message: 'Server error while retrieving ushering form details', 
      error: err.message 
    });
  }
};

/**
 * Toggle signup status for a form
 * PATCH /api/ushering/:formId/toggle-signup
 * Role: Event Office only
 */
export const toggleSignupHandler = async (req, res) => {
  try {
    // Validate params
    const { error: paramError } = usheringFormIdParamSchema.validate(req.params);
    
    if (paramError) {
      return res.status(400).json({ 
        message: paramError.details[0].message
      });
    }

    // Validate body
    const { error, value } = toggleSignupSchema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    const { formId } = req.params;
    const { isSignupOpen } = value;

    const form = await toggleSignupStatus(formId, isSignupOpen);

    return res.status(200).json({
      message: `Signups ${isSignupOpen ? 'opened' : 'closed'} successfully`,
      data: form
    });

  } catch (err) {
    console.error('Toggle signup error:', err);
    
    if (err.message === 'Ushering form not found') {
      return res.status(404).json({ message: err.message });
    }

    return res.status(500).json({ 
      message: 'Server error while toggling signup status', 
      error: err.message 
    });
  }
};

/**
 * Student applies for ushering position
 * POST /api/ushering/:formId/apply
 * Role: Student only
 */
export const studentSignupHandler = async (req, res) => {
  try {
    // Validate params
    const { error: paramError } = usheringFormIdParamSchema.validate(req.params);
    
    if (paramError) {
      return res.status(400).json({ 
        message: paramError.details[0].message
      });
    }

    // Validate body
    const { error, value } = studentSignupSchema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    const { formId } = req.params;
    const studentId = req.user._id?.toString() || req.user.id;

    // Apply for ushering position
    const result = await studentSignup(formId, studentId, value);

    // Send confirmation email with calendar link
    await sendUsheringSignupConfirmationEmail({
      to: value.email,
      firstName: value.firstName,
      eventName: result.form.event.name,
      teamName: value.selectedTeam,
      calendarLink: result.calendarLink,
      compensation: result.form.compensation,
      deadline: result.form.signupDeadline
    });

    // If capacity reached, notify Event Office
    if (result.capacityReached) {
      await notifyEventOfficeOfCapacityReached(result.form);
    }

    return res.status(201).json({
      message: 'Application submitted successfully. Check your email for the interview booking link.',
      data: result.application,
      capacityReached: result.capacityReached
    });

  } catch (err) {
    console.error('Student signup error:', err);
    
    if (err.message === 'Ushering form not found') {
      return res.status(404).json({ message: err.message });
    }
    
    if (
      err.message === 'Signups are currently closed for this ushering form' ||
      err.message === 'Signup deadline has passed' ||
      err.message === 'Only students can apply for ushering positions' ||
      err.message === 'You have already applied for this ushering form' ||
      err.message === 'Selected team does not exist in this ushering form' ||
      err.message === 'This ushering form has reached maximum capacity'
    ) {
      return res.status(400).json({ message: err.message });
    }

    // Handle duplicate key error (concurrent applications)
    if (err.code === 11000) {
      return res.status(400).json({ 
        message: 'You have already applied for this ushering form' 
      });
    }

    return res.status(500).json({ 
      message: 'Server error while submitting application', 
      error: err.message 
    });
  }
};

/**
 * Cancel student's ushering application
 * DELETE /api/ushering/:formId/application
 * Role: Student only
 */
export const cancelApplicationHandler = async (req, res) => {
  try {
    // Validate params
    const { error: paramError } = usheringFormIdParamSchema.validate(req.params);
    
    if (paramError) {
      return res.status(400).json({ 
        message: paramError.details[0].message
      });
    }

    const { formId } = req.params;
    const studentId = req.user._id?.toString() || req.user.id;

    const result = await cancelUsheringApplication(formId, studentId);

    // Notify Event Office of cancellation
    await notifyEventOfficeOfApplicationCancellation(result.form, result.application.studentData);

    return res.status(200).json({
      message: 'Application cancelled successfully',
      data: result.application
    });

  } catch (err) {
    console.error('Cancel application error:', err);
    
    if (err.message === 'Active application not found') {
      return res.status(404).json({ message: err.message });
    }

    return res.status(500).json({ 
      message: 'Server error while cancelling application', 
      error: err.message 
    });
  }
};

/**
 * Get paginated applications for an ushering form
 * GET /api/ushering/:formId/applications
 * Role: Event Office only
 */
export const getFormApplicationsHandler = async (req, res) => {
  try {
    // Validate params
    const { error: paramError } = usheringFormIdParamSchema.validate(req.params);
    
    if (paramError) {
      return res.status(400).json({ 
        message: paramError.details[0].message
      });
    }

    // Validate query
    const { error, value } = getApplicationsSchema.validate(req.query, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    const { formId } = req.params;

    const result = await getFormApplications(formId, value);

    return res.status(200).json({
      message: 'Applications retrieved successfully',
      data: result.applications,
      pagination: result.pagination
    });

  } catch (err) {
    console.error('Get form applications error:', err);
    
    if (err.message === 'Ushering form not found') {
      return res.status(404).json({ message: err.message });
    }

    return res.status(500).json({ 
      message: 'Server error while retrieving applications', 
      error: err.message 
    });
  }
};

/**
 * Delete an ushering form
 * DELETE /api/ushering/:formId
 * Role: Event Office only
 */
export const deleteUsheringFormHandler = async (req, res) => {
  try {
    // Validate params
    const { error: paramError } = usheringFormIdParamSchema.validate(req.params);
    
    if (paramError) {
      return res.status(400).json({ 
        message: paramError.details[0].message
      });
    }

    const { formId } = req.params;

    const result = await deleteUsheringForm(formId);

    // Notify all affected students
    if (result.affectedStudents.length > 0) {
      const studentIds = result.affectedStudents.map(s => s.studentId);
      const eventName = result.form.event?.name || 'the event';
      
      await notifyStudentsOfUsheringFormDeletion(eventName, studentIds);
    }

    return res.status(200).json({
      message: 'Ushering form deleted successfully',
      data: {
        form: result.form,
        notifiedStudents: result.affectedStudents.length
      }
    });

  } catch (err) {
    console.error('Delete ushering form error:', err);
    
    if (err.message === 'Ushering form not found') {
      return res.status(404).json({ message: err.message });
    }

    return res.status(500).json({ 
      message: 'Server error while deleting ushering form', 
      error: err.message 
    });
  }
};
