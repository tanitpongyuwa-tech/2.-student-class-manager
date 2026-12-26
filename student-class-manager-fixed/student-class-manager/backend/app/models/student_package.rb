class StudentPackage < ApplicationRecord
  belongs_to :student
  has_many :attendances, dependent: :restrict_with_error
  has_many :receipts, dependent: :restrict_with_error

  PACKAGE_TYPES = {
    "8_sessions_1_month" => { sessions: 8, months: 1, label: "8 ครั้ง / 1 เดือน" },
    "24_sessions_3_months" => { sessions: 24, months: 3, label: "24 ครั้ง / 3 เดือน" },
    "unlimited_1_month" => { sessions: nil, months: 1, label: "ไม่จำกัด / 1 เดือน" },
    "unlimited_3_months" => { sessions: nil, months: 3, label: "ไม่จำกัด / 3 เดือน" },
    "legacy" => { sessions: nil, months: nil, label: "แพ็กเกจเดิม" }
  }.freeze

  def self.expire_due!
    transaction do
      expired = where(status: "active")
                .where("expires_on < ?", Date.current)

      student_ids = expired.distinct.pluck(:student_id)

      expired.update_all(
        status: "expired",
        remaining_sessions: 0,
        updated_at: Time.current
      )

      student_ids.each do |student_id|
        student = Student.find_by(id: student_id)
        next unless student

        current = student.current_package

        student.update_columns(
          remaining_sessions: current&.remaining_sessions || 0
        )
      end
    end
  end

  validates :package_type, inclusion: { in: PACKAGE_TYPES.keys }
  validates :status, inclusion: { in: %w[active replaced expired] }
  validates :remaining_sessions, numericality: { only_integer: true, greater_than_or_equal_to: 0 }, allow_nil: true

  def unlimited?
    total_sessions.nil?
  end

  def active_on?(date = Date.current)
    status == "active" && starts_on <= date && (expires_on.nil? || expires_on >= date)
  end

  def label
    PACKAGE_TYPES.dig(package_type, :label) || package_type
  end
end