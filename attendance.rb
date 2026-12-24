class Attendance < ApplicationRecord
  belongs_to :student
  scope :active, -> { where(voided_at: nil) }
end
