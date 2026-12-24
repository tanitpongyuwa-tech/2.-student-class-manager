class Student < ApplicationRecord
  has_many :attendances, dependent: :restrict_with_error

  validates :first_name, :last_name, presence: true
  validates :age, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :remaining_sessions, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
end
