module Api
  class AttendancesController < ApplicationController
    def index
      student = Student.find(params[:student_id])
      render json: student.attendances.order(attended_at: :desc)
        .as_json(only: [:id, :attended_at, :sessions_deducted, :voided_at, :created_at])
    end

    # Lock the student row so two check-ins cannot spend the same final session.
    def create
      attendance = nil
      Student.transaction do
        student = Student.lock.find(params[:student_id])
        raise ActiveRecord::RecordInvalid.new(student) if student.remaining_sessions < 1
        student.update!(remaining_sessions: student.remaining_sessions - 1)
        attendance = student.attendances.create!(attended_at: Time.current, sessions_deducted: 1)
      end
      render json: { attendance: attendance, remaining_sessions: attendance.student.reload.remaining_sessions }, status: :created
    end

    # Undo is a soft void: restore one session and retain the audit record.
    def destroy
      attendance = nil
      Student.transaction do
        student = Student.lock.find(params[:student_id])
        attendance = student.attendances.lock.find(params[:id])
        raise ActiveRecord::RecordInvalid.new(attendance) if attendance.voided_at.present?
        attendance.update!(voided_at: Time.current)
        student.update!(remaining_sessions: student.remaining_sessions + attendance.sessions_deducted)
      end
      render json: { attendance: attendance, remaining_sessions: attendance.student.reload.remaining_sessions }
    end
  end
end
