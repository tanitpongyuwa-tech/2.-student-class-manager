module Api
  class AttendancesController < ApplicationController
    def undo
      attendance = Attendance.find(params[:id])
      student = attendance.student
      student.with_lock do
        if attendance.voided_at.nil?
          attendance.update!(voided_at: Time.current)
          package = attendance.student_package
          if package && attendance.sessions_deducted.to_i.positive?
            package.increment!(:remaining_sessions, attendance.sessions_deducted)
            current = student.current_package
            student.update!(remaining_sessions: current&.unlimited? ? 0 : (current&.remaining_sessions || student.remaining_sessions))
          elsif package.nil? && attendance.sessions_deducted.to_i.positive?
            student.increment!(:remaining_sessions, attendance.sessions_deducted)
          end
        end
      end
      render json: { attendance: attendance, student: student.reload }
    end
  end
end
