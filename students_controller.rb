module Api
  class StudentsController < ApplicationController
    def index
      students = Student.order(:first_name, :last_name)
      students = students.where(
        "first_name ILIKE :q OR last_name ILIKE :q OR (first_name || ' ' || last_name) ILIKE :q",
        q: "%#{params[:q]}%"
      ) if params[:q].present?
      render json: students.as_json(only: [:id, :first_name, :last_name, :age, :remaining_sessions, :created_at])
    end

    def show
      render json: student_json(Student.find(params[:id]))
    end

    def create
      student = Student.create!(student_params)
      render json: student_json(student), status: :created
    end

    def update
      student = Student.find(params[:id])
      student.update!(student_params)
      render json: student_json(student)
    end

    def destroy
      student = Student.find(params[:id])
      if student.attendances.exists?
        render json: { error: "นักเรียนมีประวัติการเข้าเรียน จึงลบไม่ได้ แนะนำให้แก้ไข/เก็บข้อมูลไว้" }, status: :unprocessable_entity
      else
        student.destroy!
        head :no_content
      end
    end

    private

    def student_params
      params.require(:student).permit(:first_name, :last_name, :age, :remaining_sessions)
    end

    def student_json(student)
      student.as_json(only: [:id, :first_name, :last_name, :age, :remaining_sessions, :created_at]).merge(
        attendances: student.attendances.order(attended_at: :desc).as_json(only: [:id, :attended_at, :voided_at])
      )
    end
  end
end
