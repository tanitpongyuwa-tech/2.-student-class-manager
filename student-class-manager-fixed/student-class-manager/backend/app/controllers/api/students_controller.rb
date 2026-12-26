module Api
  class StudentsController < ApplicationController
    before_action :set_student, only: %i[show update destroy check_in attendances]
    before_action :expire_due_packages, only: %i[index show check_in attendances]

    def index
      render json: Student.includes(:student_packages).order(:first_name, :last_name)
    end

    def show
      render json: @student
    end

    def create
      student = Student.new(student_params)
      student.registration_fee_due = true
      
      if student.save
        render json: student, status: :created
      else
        render json: { errors: student.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def update
      if @student.update(student_params)
        render json: @student
      else
        render json: { errors: @student.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def destroy
      if @student.destroy
        head :no_content
      else
        render json: { error: @student.errors.full_messages.join(", ") }, status: :unprocessable_entity
      end
    end

    def check_in
      if @student.status == "inactive"
        render json: { error: "นักเรียนถูกปิดใช้งาน ไม่สามารถเช็กชื่อได้" }, status: :unprocessable_entity
        return
      end
      attendance = nil
      @student.with_lock do
        package = @student.current_package
        if package.nil?
          render json: { error: "ไม่มีแพ็กเกจที่ใช้งานอยู่ หรือแพ็กเกจหมดอายุแล้ว" }, status: :unprocessable_entity
          return
        end
        deducted = package.unlimited? ? 0 : 1
        if !package.unlimited? && package.remaining_sessions.to_i <= 0
          render json: { error: "ไม่มีครั้งเรียนคงเหลือ" }, status: :unprocessable_entity
          return
        end
        package.decrement!(:remaining_sessions) if deducted == 1
        @student.update!(remaining_sessions: package.unlimited? ? 0 : package.remaining_sessions)
        attendance = @student.attendances.create!(student_package: package, sessions_deducted: deducted, attended_at: Time.current)
      end
      render json: { student: @student.reload, attendance: attendance }, status: :created
    end

    def attendances
      render json: @student.attendances.includes(:student_package).order(attended_at: :desc).map { |a|
        a.as_json.merge("package_label" => a.student_package&.label)
      }
    end

    private

    def expire_due_packages
      StudentPackage.expire_due!
    end

    def set_student
      @student = Student.find(params[:id])
    end

    def student_params
      params.require(:student).permit(:first_name, :last_name, :nickname, :photo_url, :age, :remaining_sessions, :school, :guardian_phone, :notes, :status)
    end

  end
end
