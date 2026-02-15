import React, { useState, useEffect } from 'react';
import { FaQrcode, FaDownload, FaEnvelope, FaUsers, FaEye } from 'react-icons/fa';
import { motion } from 'framer-motion';
import {
  generateAttendeeQRCodes,
  getAttendeeQRCodes,
  emailAttendeeQRCodes,
  downloadQRCodesZip,
  getVisitorStats
} from '../../services/qrCodeService';

const QRCodeModal = ({ application, isOpen, onClose }) => {
  const [qrCodes, setQrCodes] = useState([]);
  const [visitorStats, setVisitorStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [emailOptions, setEmailOptions] = useState({
    includeInstructions: true,
    customMessage: '',
    recipientEmail: ''
  });

  // Load QR codes and visitor stats
  const loadQRData = async () => {
    if (!application?.id) return;
    
    setLoading(true);
    setError('');

    try {
      // Load existing QR codes
      const qrResp = await getAttendeeQRCodes(application.id);
      if (qrResp.success) {
        setQrCodes(qrResp.data.qrCodes || []);
      }

      // Load visitor statistics
      const statsResp = await getVisitorStats(application.id);
      if (statsResp.success) {
        setVisitorStats(statsResp.data);
      }
    } catch (err) {
      console.error('Failed to load QR data:', err);
    }

    setLoading(false);
  };

  // Generate QR codes for all attendees
  const handleGenerateQRCodes = async () => {
    setGenerating(true);
    setError('');
    setSuccess('');

    const resp = await generateAttendeeQRCodes(application.id);
    if (resp.success) {
      setSuccess('QR codes generated successfully!');
      loadQRData(); // Refresh the data
    } else {
      setError(resp.error || 'Failed to generate QR codes');
    }
    setGenerating(false);
  };

  // Send QR codes via email
  const handleEmailQRCodes = async () => {
    setEmailing(true);
    setError('');
    setSuccess('');

    const resp = await emailAttendeeQRCodes(application.id, emailOptions);
    if (resp.success) {
      setSuccess('QR codes have been sent to your email!');
    } else {
      setError(resp.error || 'Failed to send QR codes via email');
    }
    setEmailing(false);
  };

  // Download QR codes as ZIP
  const handleDownloadQRCodes = async () => {
    setDownloading(true);
    setError('');

    const resp = await downloadQRCodesZip(application.id);
    if (!resp.success) {
      setError(resp.error || 'Failed to download QR codes');
    }
    setDownloading(false);
  };

  useEffect(() => {
    if (isOpen && application) {
      loadQRData();
    }
  }, [isOpen, application]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-4xl rounded-xl p-6 max-h-[90vh] overflow-y-auto mx-4"
        style={{ backgroundColor: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-semibold font-brand flex items-center gap-2 text-var">
              <FaQrcode className="text-primary-400" />
              Visitor QR Codes
            </h2>
            <p className="muted mt-1">
              Manage QR codes for registered visitors to your {application.type}
            </p>
          </div>
          <button
            onClick={onClose}
            className="muted hover:text-var text-xl p-2"
          >
            ×
          </button>
        </div>

        {/* Application Details */}
        <div className="p-4 rounded-lg mb-6" style={{ backgroundColor: 'var(--panel-bg)' }}>
          <h3 className="font-medium mb-3 font-brand text-var">Application Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm muted">
            <div>Type: <span className="capitalize text-var">{application.type}</span></div>
            {application.event && (
              <div>Event: <span className="text-var">{application.event.name}</span></div>
            )}
            <div>Booth Size: <span className="text-var">{application.boothSize}</span></div>
            <div>Location: <span className="text-var">{application.event?.location || application.setupLocation}</span></div>
            <div>Attendees: <span className="text-var">{application.attendees?.length || 0}</span></div>
            {application.setupDuration && (
              <div>Duration: <span className="text-var">{application.setupDuration} week{application.setupDuration !== 1 ? 's' : ''}</span></div>
            )}
          </div>
        </div>

        {/* Visitor Statistics */}
        {visitorStats && (
          <div className="bg-blue-900/20 p-4 rounded-lg mb-6">
            <h3 className="font-medium mb-3 flex items-center gap-2 font-brand text-var">
              <FaUsers className="text-blue-400" />
              Visitor Statistics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
              <div className="p-3 rounded" style={{ backgroundColor: 'var(--panel-bg)' }}>
                <div className="text-2xl font-bold font-brand text-green-400">{visitorStats.totalRegistered || 0}</div>
                <div className="text-xs muted">Total Registered</div>
              </div>
              <div className="p-3 rounded" style={{ backgroundColor: 'var(--panel-bg)' }}>
                <div className="text-2xl font-bold font-brand text-blue-400">{visitorStats.checkedIn || 0}</div>
                <div className="text-xs muted">Checked In</div>
              </div>
              <div className="p-3 rounded" style={{ backgroundColor: 'var(--panel-bg)' }}>
                <div className="text-2xl font-bold font-brand text-yellow-400">{visitorStats.pending || 0}</div>
                <div className="text-xs muted">Pending</div>
              </div>
              <div className="p-3 rounded" style={{ backgroundColor: 'var(--panel-bg)' }}>
                <div className="text-2xl font-bold font-brand text-purple-400">
                  {visitorStats.totalRegistered > 0 ? Math.round((visitorStats.checkedIn / visitorStats.totalRegistered) * 100) : 0}%
                </div>
                <div className="text-xs muted">Attendance Rate</div>
              </div>
            </div>
          </div>
        )}

        {/* Error/Success Messages */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}
        
        {success && (
          <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-300 text-sm">
            {success}
          </div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <div className="muted">Loading QR code data...</div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* QR Code Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {qrCodes.length === 0 ? (
                <button
                  onClick={handleGenerateQRCodes}
                  disabled={generating}
                  className="col-span-full flex items-center justify-center gap-2 px-6 py-4 bg-primary-600 hover:bg-primary-500 disabled:bg-slate-600 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-colors"
                >
                  <FaQrcode />
                  {generating ? 'Generating QR Codes...' : 'Generate QR Codes for All Attendees'}
                </button>
              ) : (
                <>
                  <button
                    onClick={handleEmailQRCodes}
                    disabled={emailing}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-colors"
                  >
                    <FaEnvelope />
                    {emailing ? 'Sending...' : 'Email QR Codes'}
                  </button>
                  
                  <button
                    onClick={handleDownloadQRCodes}
                    disabled={downloading}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-500 disabled:bg-slate-600 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-colors"
                  >
                    <FaDownload />
                    {downloading ? 'Downloading...' : 'Download ZIP'}
                  </button>
                  
                  <button
                    onClick={handleGenerateQRCodes}
                    disabled={generating}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-500 disabled:bg-slate-600 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-colors"
                  >
                    <FaQrcode />
                    {generating ? 'Regenerating...' : 'Regenerate'}
                  </button>
                </>
              )}
            </div>

            {/* Email Options */}
            {qrCodes.length > 0 && (
              <div className="bg-slate-800/30 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Email Options</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="includeInstructions"
                      checked={emailOptions.includeInstructions}
                      onChange={(e) => setEmailOptions(prev => ({ ...prev, includeInstructions: e.target.checked }))}
                      className="w-4 h-4 text-primary-600 bg-slate-800 border-white/20 rounded focus:ring-primary-500"
                    />
                    <label htmlFor="includeInstructions" className="text-sm text-gray-300">
                      Include instructions for attendees
                    </label>
                  </div>
                  
                  <div>
                    <label className="block text-sm mb-1">Custom Email (optional)</label>
                    <input
                      type="email"
                      value={emailOptions.recipientEmail}
                      onChange={(e) => setEmailOptions(prev => ({ ...prev, recipientEmail: e.target.value }))}
                      placeholder="Leave blank to use your account email"
                      className="w-full px-3 py-2 bg-slate-800/60 border border-white/10 rounded focus:outline-none focus:border-primary-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm mb-1">Custom Message (optional)</label>
                    <textarea
                      value={emailOptions.customMessage}
                      onChange={(e) => setEmailOptions(prev => ({ ...prev, customMessage: e.target.value }))}
                      placeholder="Add a personal message to include with the QR codes..."
                      rows={3}
                      className="w-full px-3 py-2 bg-slate-800/60 border border-white/10 rounded focus:outline-none focus:border-primary-500 resize-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* QR Code Preview */}
            {qrCodes.length > 0 && (
              <div className="bg-slate-800/30 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <FaEye />
                  Generated QR Codes ({qrCodes.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-60 overflow-y-auto">
                  {qrCodes.map((qrCode, index) => (
                    <div key={qrCode.id || index} className="bg-white p-3 rounded text-center">
                      <div className="w-24 h-24 bg-gray-200 mx-auto mb-2 flex items-center justify-center text-xs text-gray-600">
                        QR Code
                      </div>
                      <div className="text-xs text-black font-medium">
                        {qrCode.attendeeName}
                      </div>
                      <div className="text-xs text-gray-600">
                        {qrCode.attendeeEmail}
                      </div>
                      {qrCode.scannedAt && (
                        <div className="text-xs text-green-600 mt-1">
                          ✓ Checked In
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="mt-6 p-4 bg-blue-900/10 border border-blue-500/20 rounded-lg">
          <h4 className="font-medium text-blue-300 mb-2">How it works:</h4>
          <ul className="text-sm text-gray-300 space-y-1">
            <li>• QR codes are generated for each registered attendee</li>
            <li>• Attendees receive their individual QR codes via email</li>
            <li>• Scan QR codes at the event entrance to track attendance</li>
            <li>• View real-time statistics of visitor check-ins</li>
            <li>• Download or email QR codes for backup/sharing</li>
          </ul>
        </div>
      </motion.div>
    </div>
  );
};

export default QRCodeModal;