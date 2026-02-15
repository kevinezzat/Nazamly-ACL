import React, { useState } from 'react';
import defaultImg from '../../assets/landing.png'; 
import aerobicsImg from '../../assets/Aerobics-Classes.webp';
import crossCircuitImg from '../../assets/cross circuit.jpg';
import kickboxingImg from '../../assets/kickboxing-1-1024x619-1.jpg';
import pilatesImg from '../../assets/pilates-reformer-exercise-studio-three-people.jpg';
import yogaImg from '../../assets/yoga.jpg';
import zumbaImg from '../../assets/zumba.jpg';

const typeImages = {
  'aerobics': aerobicsImg,
  'cross circuit': crossCircuitImg,
  'kick-boxing': kickboxingImg,
  'pilates': pilatesImg,
  'yoga': yogaImg,
  'zumba': zumbaImg
};

const SessionCard = ({ 
  session, 
  status = 'available', // 'available', 'registered', 'full', 'closed'
  onRegister, 
  onCancel, 
  loading = false 
}) => {
  const { 
    title,
    name,
    location,
    startsAt,
    endsAt,
    durationMinutes,
    imageUrl,
    maxParticipants,
    type: sessionType
  } = session;

  const startDate = startsAt ? new Date(startsAt) : null;
  const endDate = endsAt ? new Date(endsAt) : null;
  const [hovered, setHovered] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  
  // Check if session starts in < 1 hour
  const now = new Date();
  const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
  const isTooLate = startDate && startDate < oneHourFromNow;
  
  const isRegistered = status === 'registered';
  const isFull = status === 'full';
  
  // Determine card border/style based on status
  let cardStyle = "bg-white border border-slate-200";
  if (isRegistered) {
    cardStyle = "bg-green-50 border-2 border-green-500";
  } else if (isFull) {
    cardStyle = "bg-slate-50 border border-slate-200 opacity-75";
  }

  const handleAction = (e) => {
    e.stopPropagation();
    if (loading) return;
    const sessionId = session.id || session._id;

    if (isRegistered) {
      onCancel(sessionId);
    } else {
      onRegister(sessionId);
    }
  };

  const titleCase = (str) => {
    if (!str) return '';
    return String(str)
      .replace(/-/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  // Prefer explicit title/name, otherwise use the session type (formatted)
  const displayTitle = title || name || (sessionType ? titleCase(sessionType) : 'Gym Session');

  // Determine image
  const normalizedType = String(sessionType || '').toLowerCase();
  const typeImage = typeImages[normalizedType];
  const displayImage = imageUrl || typeImage || defaultImg;

  return (
    <div
      className={`group relative overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col h-full ${cardStyle}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ width: 285, ...(hovered ? { border: '2px solid #4F4CEE', filter: 'drop-shadow(6px 8px 0px #0022BA)' } : {}) }}
    >
      {/* Image Section */}
      <div className="relative h-40 overflow-hidden bg-slate-200">
        <img
          src={displayImage}
          alt={displayTitle}
          className="w-full h-full object-cover"
        />
        {/* Hover action: Details toggle - Removed per request */}
        {/* <div className="absolute inset-0 flex items-start justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); setDetailsOpen((o) => !o); }}
            className="bg-white/10 hover:bg-white/20 text-white px-2 py-1 rounded text-xs"
            aria-label="Toggle details"
          >
            {detailsOpen ? 'Close' : 'Details'}
          </button>
        </div> */}
      </div>

      {/* Content Section */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-bold text-lg text-slate-800 mb-1 line-clamp-1">{displayTitle}</h3>
        
        <div className="text-sm text-slate-600 mb-3 flex items-center gap-2">
          <span>{location || 'Gym'}</span>
          {durationMinutes && <span>• {durationMinutes} min</span>}
        </div>

        <div className="space-y-2 mb-4">
          {startDate && (
            <div className="flex items-center text-sm text-slate-700">
              <span className="font-medium w-16">Date:</span>
              <span>{startDate.toLocaleDateString()}</span>
            </div>
          )}
          {startDate && (
            <div className="flex items-center text-sm text-slate-700">
              <span className="font-medium w-16">Time:</span>
              <span>
                {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                {endDate && ` - ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
              </span>
            </div>
          )}
          {maxParticipants && (
            <div className="flex items-center text-sm text-slate-700">
              <span className="font-medium w-16">Capacity:</span>
              <span>{maxParticipants} spots</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-auto pt-2">
          {isRegistered ? (
            <button
              onClick={handleAction}
              disabled={loading}
              className="w-full py-2 px-4 bg-white border border-green-600 text-green-700 font-medium rounded hover:bg-green-50 transition-colors disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Cancel Attendance'}
            </button>
          ) : (
            <button
              onClick={handleAction}
              disabled={loading || isFull || isTooLate}
              className={`w-full py-2 px-4 font-medium rounded text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed
                ${isFull || isTooLate ? 'bg-slate-400' : 'bg-indigo-600 hover:bg-indigo-700'}
              `}
            >
              {loading ? 'Processing...' : 
               isFull ? 'Session Full' : 
               isTooLate ? 'Registration Closed' : 'Register'}
            </button>
          )}
          {isTooLate && !isRegistered && (
            <p className="text-xs text-red-500 mt-2 text-center">
              Registration closes 1 hour before start.
            </p>
          )}
        </div>
      </div>
      {/* Expandable details panel */}
      <div className={`px-3 transition-all duration-300 ease-out ${detailsOpen ? 'max-h-[420px] py-3 overflow-y-auto' : 'max-h-0 overflow-hidden'}`}>
        <div className="text-xs text-slate-500 mb-2">Details</div>
        <div className="text-sm text-slate-700 mb-3 p-3 bg-slate-100 rounded">
          {session.description || session.details || 'No additional details provided.'}
        </div>
      </div>
    </div>
  );
};

export default SessionCard;
