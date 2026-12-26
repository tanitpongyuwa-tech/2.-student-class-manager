
module Api
  class StudentPackagesController < ApplicationController
    before_action :set_student

    def index
      render json: @student.student_packages.order(created_at: :desc)
    end

    def create
      type = params.require(:package_type)
      definition = StudentPackage::PACKAGE_TYPES[type]

      return render json: { error: "ไม่รู้จักแพ็กเกจนี้" },
                    status: :unprocessable_entity unless definition && type != "legacy"

      mode = params[:renewal_mode].presence || "restart"

      return render json: { error: "รูปแบบการต่อแพ็กเกจไม่ถูกต้อง" },
                    status: :unprocessable_entity unless %w[restart accumulate].include?(mode)

      package = nil
      receipt = nil

      @student.with_lock do
        old = @student.current_package
        carry_sessions = 0
        starts_on = Date.current
        expires_base = Date.current
        extending_same_kind = false

        if mode == "accumulate" && old && old.active_on?
          if !old.unlimited? && !definition[:sessions].nil?
            carry_sessions = old.remaining_sessions.to_i
            starts_on = old.starts_on
            expires_base = [old.expires_on || Date.current, Date.current].max
            extending_same_kind = true
          elsif old.unlimited? && definition[:sessions].nil?
            starts_on = old.starts_on
            expires_base = [old.expires_on || Date.current, Date.current].max
            extending_same_kind = true
          end
        end

        old.update!(status: "replaced") if old

        expires_on = expires_base.advance(months: definition[:months])
        expires_on -= 1.day unless extending_same_kind

        total = definition[:sessions].nil? ? nil : definition[:sessions] + carry_sessions

        package = @student.student_packages.create!(
          package_type: type,
          total_sessions: total,
          remaining_sessions: total,
          starts_on: starts_on,
          expires_on: expires_on,
          status: "active",
          renewal_mode: mode
        )

        @student.update!(
          remaining_sessions: package.unlimited? ? 0 : package.remaining_sessions
        )

        receipt = ReceiptCreator.new(
          student: @student,
          student_package: package,
          charge_uniform: params[:charge_uniform],
          uniform_discount_percent: params[:uniform_discount_percent],
          new_student: @student.registration_fee_due
        ).call

        if @student.registration_fee_due
          @student.update!(registration_fee_due: false)
        end
      end

      render json: {
        student: @student.reload,
        package: package,
        receipt: receipt
      }, status: :created

    rescue ActiveRecord::RecordInvalid => e
      Rails.logger.error("PACKAGE ERROR: #{e.full_message}")
      render json: { errors: e.record.errors.full_messages },
            status: :unprocessable_entity
    rescue StandardError => e
      Rails.logger.error("PACKAGE ERROR: #{e.full_message}")
      render json: { error: e.message },
            status: :internal_server_error
    end

    private

    def set_student
      @student = Student.find(params[:student_id])
    end
  end
end
