/**
 * UpcomingAppointment.tsx
 * Card displaying upcoming consultation or visa expert verification appointment.
 * Matches the reference design (Desktop & Mobile).
 */
import React from 'react';
import { Calendar } from 'lucide-react';

export interface UpcomingAppointmentProps {
  hasAppointment?: boolean;
  title?: string;
  expertName?: string;
  dateTime?: string;
  onViewAppointment?: () => void;
}

export const UpcomingAppointment: React.FC<UpcomingAppointmentProps> = ({
  hasAppointment = false,
  title = "No Upcoming Appointments",
  dateTime,
  onViewAppointment,
}) => {
  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-[24px] border border-[#dccaf7]/70 p-5 sm:p-7 shadow-[0_16px_40px_-18px_rgba(67,15,122,0.12),0_2px_6px_rgba(0,0,0,0.02)] hover:shadow-[0_24px_50px_-16px_rgba(67,15,122,0.2)] hover:border-[#c4a6f0] transition-all duration-300 flex flex-col justify-between h-full text-center">
      <div>
        <h3 className="text-sm font-extrabold text-[#1b1233] tracking-tight mb-5 text-left">
          Upcoming Appointment
        </h3>

        <div className="flex flex-col items-center text-center space-y-3 py-2">
          {/* Soft Purple/Emerald Calendar Icon Container */}
          <div className={`w-14 h-14 rounded-2xl ${hasAppointment ? 'bg-[#eee3fc] text-[#430f7a] border border-[#dccaf7]' : 'bg-[#f7f2fe] text-[#6b34b3] border border-[#dccaf7]/80'} flex items-center justify-center shadow-2xs`}>
            <Calendar className="w-7 h-7 stroke-[2.2]" />
          </div>

          <div className="space-y-1 max-w-xs">
            <h4 className="text-sm font-extrabold text-[#1b1233] leading-snug">
              {hasAppointment ? title : "No Consultations Scheduled"}
            </h4>
            <p className="text-xs text-[#675f80] font-medium">
              {hasAppointment ? (dateTime || 'Scheduled') : "Book a 1-on-1 session with a certified visa expert for profile guidance."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-[#f7f2fe]">
        <button
          type="button"
          onClick={onViewAppointment}
          className={`w-full py-2.5 px-5 rounded-full font-bold text-xs text-center transition-all cursor-pointer shadow-xs ${
            hasAppointment
              ? 'border border-[#dccaf7] text-[#430f7a] hover:bg-[#f7f2fe] hover:border-[#581db5]'
              : 'bg-gradient-to-r from-[#430f7a] via-[#581db5] to-[#6c22c3] hover:from-[#4f118c] hover:to-[#892dd8] text-white shadow-[0_8px_22px_-6px_rgba(88,29,181,0.45)]'
          }`}
        >
          {hasAppointment ? 'View Appointment' : 'Book 1-on-1 Session'}
        </button>
      </div>
    </div>
  );
};
export default UpcomingAppointment;
