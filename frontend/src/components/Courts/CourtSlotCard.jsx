import React, { useState, useEffect } from 'react';
import { fetchCourtSlots, reserveCourt } from '../../services/courtsService';
import toast from 'react-hot-toast';

const FIXED_SLOTS = ["08:15", "10:00", "11:45", "13:45", "15:45"];

export default function CourtSlotCard({ court, date, embedded = false }) {
  const [slotsData, setSlotsData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [myReservations, setMyReservations] = useState(new Set());

  useEffect(() => {
    if (!court?._id && !court?.id) return;
    if (!date) return;

    const loadSlots = async () => {
      setLoading(true);
      setError(null);
      setMyReservations(new Set());
      
      const courtId = court._id || court.id;
      const result = await fetchCourtSlots(courtId, date);
      
      if (result.success) {
        setSlotsData(result.data.slots || []);
      } else {
        setError(result.message);
      }
      setLoading(false);
    };

    loadSlots();
  }, [court?._id, court?.id, date]);

  const handleReserve = async (startTime) => {
    const courtId = court?._id || court?.id;
    if (!courtId || !date) return;

    const result = await reserveCourt(courtId, date, startTime);
    if (result.success) {
      toast.success('Court reserved successfully! Points will be awarded when reservation time arrives.', {
        duration: 6000,
      });
      
      // Optimistically mark this slot as reserved by me
      setMyReservations(prev => new Set(prev).add(startTime));
    } else {
      alert(result.message);
    }
  };

  if (loading) {
    return (
      <div className={embedded ? "animate-pulse" : "p-6 card-surface rounded-lg shadow-md animate-pulse"}>
        <div className="h-4 rounded w-1/3 mb-4" style={{ backgroundColor: 'var(--muted)', opacity: 0.3 }}></div>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-8 rounded" style={{ backgroundColor: 'var(--muted)', opacity: 0.2 }}></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={embedded ? "" : "p-6 card-surface rounded-lg shadow-md"}>
        <p className="text-red-500 text-sm">Error loading slots: {error}</p>
      </div>
    );
  }

  return (
    <div className={embedded ? "" : "p-6 card-surface rounded-lg shadow-md"}>
      {!embedded && (
        <h3 className="text-lg font-semibold text-var font-brand mb-4">
          Available Slots for {date}
        </h3>
      )}
      
      <div className="flex flex-col gap-2">
        {FIXED_SLOTS.map((time) => {
          const isMyReservation = myReservations.has(time);
          const slotInfo = slotsData.find(s => s.startTime === time);
          
          let status = 'Booked';
          if (isMyReservation) {
            status = 'Reserved';
          } else if (slotInfo && slotInfo.isAvailable) {
            status = 'Available';
          }

          const slotStyles = {
            Available: {
              backgroundColor: 'var(--slot-available-bg)',
              color: 'var(--slot-available-text)',
              cursor: 'pointer',
            },
            Booked: {
              backgroundColor: 'var(--slot-booked-bg)',
              color: 'var(--slot-booked-text)',
              cursor: 'not-allowed',
            },
            Reserved: {
              backgroundColor: 'var(--slot-reserved-bg)',
              color: 'var(--slot-reserved-text)',
              cursor: 'not-allowed',
              boxShadow: '0 0 0 2px var(--slot-reserved-ring)',
            },
          };

          return (
            <button
              key={time}
              onClick={() => status === 'Available' && handleReserve(time)}
              disabled={status !== 'Available'}
              className="w-full py-4 px-6 rounded-none text-sm font-medium font-brand transition-all duration-200 shadow-sm hover:shadow flex items-center justify-center"
              style={slotStyles[status]}
              onMouseEnter={(e) => {
                if (status === 'Available') {
                  e.currentTarget.style.backgroundColor = 'var(--slot-available-hover)';
                }
              }}
              onMouseLeave={(e) => {
                if (status === 'Available') {
                  e.currentTarget.style.backgroundColor = 'var(--slot-available-bg)';
                }
              }}
            >
              {status === 'Reserved' ? 'Reserved' : status === 'Booked' ? 'Booked' : time}
            </button>
          );
        })}
      </div>
    </div>
  );
}
