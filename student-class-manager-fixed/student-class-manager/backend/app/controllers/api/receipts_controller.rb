module Api
  class ReceiptsController < ApplicationController
    before_action :set_student

    def index
      receipts = @student.receipts
        .includes(:student_package)
        .order(issued_on: :desc, created_at: :desc)

      render json: receipts
    end

    private

    def set_student
      @student = Student.find(params[:student_id])
    end
  end
end