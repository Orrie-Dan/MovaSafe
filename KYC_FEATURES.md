# KYC (Know Your Customer) Features

## Overview

KYC verification has been implemented to ensure user identity verification before allowing full access to wallet features.

## Features Implemented

### ✅ Backend API Endpoints

1. **POST /api/kyc/submit** - Submit KYC documents
   - Upload ID document (image or PDF)
   - Upload selfie photo
   - Files stored in `backend/uploads/kyc/`

2. **GET /api/kyc/status** - Get KYC verification status
   - Returns current verification status

3. **POST /api/kyc/approve/:userId** - Admin approve KYC (Admin only)
   - Approves user's KYC verification

4. **POST /api/kyc/reject/:userId** - Admin reject KYC (Admin only)
   - Rejects KYC with optional reason

5. **GET /api/kyc/pending** - Get pending KYC submissions (Admin only)
   - Lists all users waiting for KYC approval

### ✅ Mobile App Features

1. **KYC Screen** (`KYCScreen.js`)
   - Upload ID document (camera or gallery)
   - Take/upload selfie photo
   - Submit for verification
   - View verification status

2. **Profile Integration**
   - KYC status displayed in Profile screen
   - Quick access to KYC verification

## How to Use

### For Users

1. **Go to Profile tab**
2. **Tap "KYC Verification"**
3. **Upload ID Document:**
   - Tap "Upload ID Document"
   - Choose from gallery or take photo
4. **Take Selfie:**
   - Tap "Take Selfie" (camera only)
   - Ensure face is clearly visible
5. **Tap "Submit for Verification"**
6. **Wait for admin approval**

### For Admins

1. **Login as Admin** (`admin@g2.com` / `admin123`)
2. **Use API endpoint** to view pending submissions:
   ```bash
   GET /api/kyc/pending
   ```
3. **Approve or reject** via API:
   ```bash
   POST /api/kyc/approve/:userId
   POST /api/kyc/reject/:userId
   ```

## File Storage

- **Location**: `backend/uploads/kyc/`
- **Naming**: `kyc-{userId}-{timestamp}.{ext}`
- **Size Limit**: 20MB per file
- **Allowed Types**: JPEG, PNG, PDF

## Security

- Files are stored securely on server
- Only authenticated users can submit
- Only admins can approve/reject
- File validation (type and size)

## Next Steps (Future Enhancements)

1. **Admin Dashboard** - Web interface for KYC management
2. **Automatic Verification** - AI-based document verification
3. **Face Matching** - Compare selfie with ID photo
4. **OCR** - Extract data from ID documents
5. **Notifications** - Email/SMS when KYC is approved/rejected

## API Examples

### Submit KYC
```javascript
const formData = new FormData();
formData.append('idDocument', {
  uri: idDocument.uri,
  type: 'image/jpeg',
  name: 'id.jpg',
});
formData.append('selfie', {
  uri: selfie.uri,
  type: 'image/jpeg',
  name: 'selfie.jpg',
});

await kycAPI.submit(formData);
```

### Check Status
```javascript
const response = await kycAPI.getStatus();
console.log(response.data.kyc_verified); // true/false
```

### Admin Approve
```javascript
await kycAPI.approve(userId);
```

## Troubleshooting

### Upload Fails
- Check file size (max 5MB)
- Ensure file is JPEG, PNG, or PDF
- Check network connection
- Verify backend is running

### Status Not Updating
- Reload app after admin approval
- Check backend logs for errors
- Verify user ID is correct

---

**Status**: ✅ Fully Implemented
**Version**: 1.0.0
