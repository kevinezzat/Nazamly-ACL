import User from '../models/User.js';

/**
 * Get all users with pagination, filtering, and sorting
 * @param {Object} options - Query options
 * @param {number} options.page - Page number (default: 1)
 * @param {number} options.limit - Items per page (default: 10)
 * @param {string} options.role - Filter by role
 * @param {string} options.status - Filter by status
 * @param {string} options.search - Search by email (partial match)
 * @param {string} options.sortBy - Sort field (createdAt, alphabetical)
 * @param {string} options.sortOrder - Sort order (asc, desc)
 * @param {string} options.excludeUserId - User ID to exclude from results
 * @returns {Promise<Object>} Users data with pagination info
 */
export const getAllUsers = async (options) => {
    const {
        page = 1,
        limit = 10,
        role,
        status,
        search,
        sortBy,
        sortOrder = 'desc',
        excludeUserId
    } = options;

    // Build filter object
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
        // Case-insensitive partial match using regex
        filter.email = { $regex: search, $options: 'i' };
    }
    if (excludeUserId) {
        // Exclude the caller user
        filter._id = { $ne: excludeUserId };
    }

    // Build sort object
    const sortOptions = {};
    if (sortBy) {
        // User specified sortBy - use it
        const sortDirection = sortOrder === 'asc' ? 1 : -1;
        // Map 'alphabetical' to 'email' field for sorting
        const sortField = sortBy === 'alphabetical' ? 'email' : sortBy;
        sortOptions[sortField] = sortDirection;
    } else if (search) {
        // No sortBy but search exists - sort alphabetically for relevance
        sortOptions.email = 1;
    }
    // If neither sortBy nor search, sortOptions remains empty -> natural/insertion order

    // Calculate skip
    const skip = (page - 1) * limit;

    // Build query
    let query = User.find(filter)
        .select('-password') // Exclude password field
        .skip(skip)
        .limit(parseInt(limit));

    // Only apply sort if sortOptions has properties
    if (Object.keys(sortOptions).length > 0) {
        query = query.sort(sortOptions);
    }

    // Execute queries
    const [users, totalCount] = await Promise.all([
        query.lean(),
        User.countDocuments(filter)
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return {
        users,
        pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalCount,
            limit: parseInt(limit),
            hasNextPage,
            hasPrevPage
        }
    };
};

/**
 * Get user by ID
 * @param {string} userId - User ID
 * @param {boolean} includePassword - Whether to include password field (default: false)
 * @returns {Promise<Object>} User object
 */
export const getUserById = async (userId, includePassword = false) => {
    const query = User.findById(userId);
    
    if (!includePassword) {
        query.select('-password');
    }
    
    const user = await query;
    if (!user) {
        throw new Error('User not found');
    }
    
    return user;
};

/**
 * Update user fields
 * @param {string} userId - User ID
 * @param {Object} updates - Fields to update
 * @param {Object} options - Update options
 * @param {boolean} options.allowPasswordUpdate - Allow password field update (default: false)
 * @param {boolean} options.allowRoleUpdate - Allow role field update (default: false)
 * @param {boolean} options.allowStatusUpdate - Allow status field update (default: false)
 * @returns {Promise<Object>} Updated user
 */
export const updateUser = async (userId, updates, options = {}) => {
    const {
        allowPasswordUpdate = false,
        allowRoleUpdate = false,
        allowStatusUpdate = false
    } = options;

    // Always protected fields that should never be updated
    const alwaysProtectedFields = ['_id', 'createdAt', 'updatedAt', 'deletedAt'];
    
    // Conditionally protected fields based on options
    const conditionallyProtectedFields = [];
    if (!allowPasswordUpdate) conditionallyProtectedFields.push('password');
    if (!allowRoleUpdate) conditionallyProtectedFields.push('role');
    if (!allowStatusUpdate) conditionallyProtectedFields.push('status');

    // Combine all protected fields
    const protectedFields = [...alwaysProtectedFields, ...conditionallyProtectedFields];

    // Check if any protected fields are being attempted to update
    const requestedFields = Object.keys(updates);
    const attemptedProtectedFields = requestedFields.filter(field => 
        protectedFields.includes(field)
    );

    if (attemptedProtectedFields.length > 0) {
        const fieldList = attemptedProtectedFields.join(', ');
        const suggestions = [];
        
        if (attemptedProtectedFields.includes('password')) {
            suggestions.push('use allowPasswordUpdate: true option');
        }
        if (attemptedProtectedFields.includes('role')) {
            suggestions.push('use allowRoleUpdate: true option');
        }
        if (attemptedProtectedFields.includes('status')) {
            suggestions.push('use allowStatusUpdate: true option');
        }
        if (attemptedProtectedFields.some(f => alwaysProtectedFields.includes(f))) {
            suggestions.push('these fields cannot be updated');
        }

        const suggestionText = suggestions.length > 0 
            ? ` (${suggestions.join(', ')})` 
            : '';
        
        throw new Error(`Cannot update protected field(s): ${fieldList}${suggestionText}`);
    }

    // Check if there are any fields left to update
    if (requestedFields.length === 0) {
        throw new Error('No fields provided to update');
    }

    // Update user with validation
    const user = await User.findByIdAndUpdate(
        userId,
        updates,
        { 
            new: true, 
            runValidators: true,
            context: 'query' // Ensures validators run properly
        }
    ).select('-password');
    
    if (!user) {
        throw new Error('User not found');
    }
    
    return user;
};

/**
 * Update user profile (safe fields only)
 * Allows updating: firstName, lastName, universityId, CompanyName, adminName, profilePicture
 * @param {string} userId - User ID
 * @param {Object} profileData - Profile data to update
 * @returns {Promise<Object>} Updated user
 */
export const updateUserProfile = async (userId, profileData) => {
    // Whitelist of safe fields that users can update themselves
    const allowedFields = [
        'firstName',
        'lastName',
        'universityId',
        'CompanyName',
        'adminName',
        'profilePicture'
    ];

    // Check for disallowed fields
    const requestedFields = Object.keys(profileData);
    const disallowedFields = requestedFields.filter(field => !allowedFields.includes(field));
    
    if (disallowedFields.length > 0) {
        throw new Error(`Cannot update the following field(s): ${disallowedFields.join(', ')}. Allowed fields are: ${allowedFields.join(', ')}`);
    }

    // Filter updates to only allowed fields (this should pass all now, but kept for safety)
    const sanitizedUpdates = {};
    allowedFields.forEach(field => {
        if (field in profileData) {
            sanitizedUpdates[field] = profileData[field];
        }
    });

    // Check if there are any fields to update
    if (Object.keys(sanitizedUpdates).length === 0) {
        throw new Error('No fields provided to update');
    }

    // Update user
    const user = await User.findByIdAndUpdate(
        userId,
        sanitizedUpdates,
        { 
            new: true, 
            runValidators: true,
            context: 'query'
        }
    ).select('-password');
    
    if (!user) {
        throw new Error('User not found');
    }
    
    return user;
};

/**
 * Update vendor documents
 * @param {string} userId - User ID
 * @param {Object} documents - Document objects with url and publicId
 * @returns {Promise<Object>} Updated user
 */
export const updateVendorDocuments = async (userId, documents) => {
    const user = await User.findById(userId);
    
    if (!user) {
        throw new Error('User not found');
    }
    
    if (user.role !== 'Vendor') {
        throw new Error('User is not a vendor');
    }
    
    // Update documents
    if (documents.taxCard) {
        user.taxCard = documents.taxCard;
    }
    
    if (documents.companyLogo) {
        user.companyLogo = documents.companyLogo;
    }
    
    if (documents.profilePicture) {
        user.profilePicture = documents.profilePicture;
    }
    
    await user.save();
    return user;
};

/**
 * Get vendor documents
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Vendor documents
 */
export const getVendorDocuments = async (userId) => {
    const user = await User.findById(userId).select('taxCard companyLogo profilePicture role');
    
    if (!user) {
        throw new Error('User not found');
    }
    
    if (user.role !== 'Vendor') {
        throw new Error('User is not a vendor');
    }
    
    return {
        taxCard: user.taxCard,
        companyLogo: user.companyLogo,
        profilePicture: user.profilePicture
    };
};
