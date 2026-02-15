# Vendor Document Upload Setup

## Overview

This feature allows vendors to upload their tax card and company logo during registration to prove company validity. The feature includes:

1. **Required uploads during vendor signup**: Tax card and company logo
2. **Optional upload**: Profile picture
3. **Document management**: Vendors can view and update their documents after registration

## Implementation Details

### Backend Changes

#### 1. User Model Updates (`models/User.js`)
- Added `taxCard` field: `{ url: String, publicId: String }`
- Added `companyLogo` field: `{ url: String, publicId: String }`
- Existing `profilePicture` field can also be used by vendors

#### 2. Upload Middleware (`middleware/uploadMiddleware.js`)
- Enhanced file filter to accept PDFs for tax cards and images for logos
- Added `uploadVendorDocuments()` middleware for multi-file upload
- Supports: `taxCard` (PDF/image), `companyLogo` (image), `profilePicture` (image, optional)

#### 3. Cloudinary Configuration (`config/cloudinary.js`)
- Added `uploadVendorDocument()` function with file type-specific settings
- Organizes uploads in folders: `/nazamly/vendors/{vendorId}/{documentType}/`
- Different transformations for different document types

#### 4. Auth Controller (`controllers/authController.js`)
- Updated vendor signup to require `taxCard` and `companyLogo` uploads
- Creates user first, then uploads documents, then updates user with URLs
- Proper error handling for failed uploads

#### 5. Vendor Routes (`routes/vendorRoutes.js`)
- Added `GET /vendor/me/documents` - View uploaded documents
- Added `PUT /vendor/me/documents/:type` - Update specific document

#### 6. Vendor Controller (`controllers/vendorController.js`)
- Added `getVendorDocuments()` and `updateVendorDocument()` functions
- Proper validation and error handling

#### 7. User Service (`services/userService.js`)
- Added `updateVendorDocuments()` and `getVendorDocuments()` functions

## Required Environment Variables

Make sure these Cloudinary environment variables are set in your `.env` file:

```bash
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
MAX_FILE_SIZE_MB=5
```

## API Usage

### 1. Vendor Signup (with documents)

**Endpoint**: `POST /api/auth/signup`  
**Content-Type**: `multipart/form-data`

**Form Fields**:
```javascript
role: "Vendor"
email: "vendor@company.com"
password: "securePassword123"
companyName: "My Company"
taxCard: [File] // PDF or image, required
companyLogo: [File] // Image, required
profilePicture: [File] // Image, optional
```

### 2. View Vendor Documents

**Endpoint**: `GET /api/vendor/me/documents`  
**Authentication**: Required (Vendor role)

**Response**:
```json
{
  "message": "Vendor documents retrieved successfully",
  "data": {
    "taxCard": {
      "url": "https://res.cloudinary.com/...",
      "publicId": "nazamly/vendors/.../taxCard/..."
    },
    "companyLogo": {
      "url": "https://res.cloudinary.com/...",
      "publicId": "nazamly/vendors/.../companyLogo/..."
    },
    "profilePicture": {
      "url": "https://res.cloudinary.com/...",
      "publicId": "nazamly/vendors/.../profilePicture/..."
    }
  }
}
```

### 3. Update Vendor Document

**Endpoint**: `PUT /api/vendor/me/documents/{type}`  
**Content-Type**: `multipart/form-data`  
**Authentication**: Required (Vendor role)

**Types**: `taxCard`, `companyLogo`, `profilePicture`

**Form Field**:
```javascript
document: [File]
```

## File Requirements

- **Tax Card**: PDF or image (JPEG, PNG, GIF, WebP), max 5MB
- **Company Logo**: Image (JPEG, PNG, GIF, WebP), max 5MB  
- **Profile Picture**: Image (JPEG, PNG, GIF, WebP), max 5MB

## Error Handling

- Missing required files during vendor signup: 400 Bad Request
- Invalid file types: 400 Bad Request  
- File size exceeded: 400 Bad Request
- Upload failures: 500 Internal Server Error
- Non-vendor users accessing document endpoints: 403 Forbidden

## Frontend Integration Notes

### For Vendor Signup Form

1. Use `multipart/form-data` form encoding
2. Include file input fields for `taxCard` (required) and `companyLogo` (required)
3. Optionally include `profilePicture` field
4. Handle upload progress and errors appropriately

### For Document Management

1. Implement a vendor dashboard to view uploaded documents
2. Allow individual document updates via the PUT endpoint
3. Display document URLs/thumbnails where appropriate
4. Handle the different file types (PDFs vs images) for display

## Testing

To test the implementation:

1. Ensure Cloudinary credentials are configured
2. Test vendor signup with required documents
3. Test document retrieval endpoint
4. Test document update endpoints
5. Verify error handling for various scenarios

## Security Considerations

- File type validation is enforced at multiple levels
- File size limits prevent abuse
- Documents are organized by vendor ID in Cloudinary
- Authentication and authorization required for document operations
- Public IDs are stored for potential document deletion in the future

## Future Enhancements

1. **Document Verification**: Admin approval workflow for uploaded documents
2. **Document Expiration**: Tax card expiration date tracking
3. **Document Deletion**: Cleanup old documents when new ones are uploaded
4. **Batch Upload**: Allow multiple document uploads at once
5. **Document Status**: Track document approval status in the database