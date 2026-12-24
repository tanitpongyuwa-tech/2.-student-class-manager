module Api
  class AttendancesController < ApplicationController
    def undo
      attendance = Attendance.find(params[:id]); student = attendance.student
      student.with_lock do
        if attendance.voided_at.nil?
          attendance.update!(voided_at: Time.current)
          student.increment!(:remaining_sessions, attendance.sessions_deducted)
        end
      end
      render json: { attendance: attendance, student: student.reload }
    end
  end
end
