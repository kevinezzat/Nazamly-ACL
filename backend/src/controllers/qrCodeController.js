import { generateEventQRCode, generateEventQRCodeBuffer } from '../services/qrCodeService.js';
import Event from '../models/Event.js';

/**
 * Generate QR code for external visitors (Requirement 51)
 * Events Office can generate QR codes for bazaars and career fairs
 * GET /api/events/:eventId/qr-code
 */
export const generateQRCodeHandler = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { format } = req.query; // format can be 'json' (default) or 'download'

    // If download format, return PNG buffer
    if (format === 'download') {
      const buffer = await generateEventQRCodeBuffer(eventId);
      
      res.set({
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="event-${eventId}-qr.png"`
      });
      
      return res.send(buffer);
    }

    // Default: Return JSON with data URL
    const qrData = await generateEventQRCode(eventId, req.user._id);

    res.status(200).json(qrData);
  } catch (error) {
    console.error('Generate QR code error:', error);
    
    if (error.message === 'Event not found') {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    if (error.message.includes('QR codes can only be generated')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Failed to generate QR code', error: error.message });
  }
};

/**
 * Verify external visitor token and return event details
 * Public endpoint - no authentication required
 * GET /api/events/external/verify?token={token}
 */
export const verifyExternalVisitorToken = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ message: 'Token is required' });
    }

    // Decode the token
    let tokenData;
    try {
      const decodedString = Buffer.from(token, 'base64').toString('utf-8');
      tokenData = JSON.parse(decodedString);
    } catch (decodeError) {
      return res.status(400).json({ message: 'Invalid token format' });
    }

    // Validate token type
    if (tokenData.type !== 'external-visitor') {
      return res.status(400).json({ message: 'Invalid token type' });
    }

    // Check if token has expired
    const expiresAt = new Date(tokenData.expiresAt);
    if (new Date() > expiresAt) {
      return res.status(400).json({ message: 'Token has expired. This event has ended.' });
    }

    // Get event details
    const event = await Event.findById(tokenData.eventId)
      .select('name type description location startDate endDate status price capacity restrictedTo');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Verify event is still published
    if (event.status !== 'Published') {
      return res.status(400).json({ message: 'This event is no longer available' });
    }

    // Return event details for external visitor
    return res.status(200).json({
      success: true,
      message: 'Token verified successfully',
      event: {
        id: event._id,
        name: event.name,
        type: event.type,
        description: event.description,
        location: event.location,
        startDate: event.startDate,
        endDate: event.endDate,
        price: event.price || 0,
        capacity: event.capacity,
        restrictedTo: event.restrictedTo || []
      },
      tokenData: {
        generatedAt: tokenData.generatedAt,
        expiresAt: tokenData.expiresAt
      }
    });

  } catch (error) {
    console.error('Verify external visitor token error:', error);
    return res.status(500).json({ message: 'Failed to verify token', error: error.message });
  }
};
