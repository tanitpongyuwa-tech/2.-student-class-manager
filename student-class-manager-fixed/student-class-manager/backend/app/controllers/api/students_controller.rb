module Api
  class StudentsController < ApplicationController
    before_action :set_student, only: [:show, :update, :destroy, :check_in, :attendances]
    def index; render json: Student.order(:first_name, :last_name); end
    def show; render json: @student; end
    def create
      student = Student.new(student_params)
      if student.save; render json: student, status: :created
      else; render json: { errors: student.errors.full_messages }, status: :unprocessable_entity; end
    end
    def update
      if @student.update(student_params); render json: @student
      else; render json: { errors: @student.errors.full_messages }, status: :unprocessable_entity; end
    end
    def destroy; @student.destroy!; head :no_content; end
    def check_in
      attendance = nil
      @student.with_lock do
        if @student.remaining_sessions <= 0
          render json: { error: "ไม่มีครั้งเรียนคงเหลือ" }, status: :unprocessable_entity
          return
        end
        @student.decrement!(:remaining_sessions)
        attendance = @student.attendances.create!(sessions_deducted: 1, attended_at: Time.current)
      end
      render json: { student: @student.reload, attendance: attendance }, status: :created
    end
    def attendances; render json: @student.attendances.order(attended_at: :desc); end
    private
    def set_student; @student = Student.find(params[:id]); end
    def student_params; params.require(:student).permit(:first_name, :last_name, :age, :remaining_sessions); end
  end
end
