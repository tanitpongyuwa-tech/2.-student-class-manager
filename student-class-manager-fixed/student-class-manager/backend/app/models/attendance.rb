class Attendance < ApplicationRecord
  belongs_to :student
  belongs_to :student_package, optional: true

  scope :active, -> { where(voided_at: nil) }
end
