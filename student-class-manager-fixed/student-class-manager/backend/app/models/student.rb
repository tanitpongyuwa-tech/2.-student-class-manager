class Student < ApplicationRecord
  has_many :attendances, dependent: :restrict_with_error
  has_many :student_packages, dependent: :restrict_with_error
  has_many :receipts, dependent: :restrict_with_error

  validates :first_name, :last_name, presence: true
  validates :age, numericality: { only_integer: true, greater_than_or_equal_to: 0 }, allow_nil: true
  validates :remaining_sessions, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :status, inclusion: { in: %w[active inactive] }

  def current_package
    student_packages.where(status: "active").where("starts_on <= ?", Date.current)
      .where("expires_on IS NULL OR expires_on >= ?", Date.current).order(starts_on: :desc, id: :desc).first
  end

  def as_json(options = {})
    package = current_package
    super(options.except(:include)).merge(
      "unlimited" => package&.unlimited? || false,
      "remaining_sessions" => package&.unlimited? ? 0 : (package&.remaining_sessions || remaining_sessions),
      "current_package" => package&.as_json(only: %i[id package_type total_sessions remaining_sessions starts_on expires_on status renewal_mode]),
      "package_label" => package&.label
    )
  end
end
