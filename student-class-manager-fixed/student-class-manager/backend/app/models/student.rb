class Student < ApplicationRecord
  has_many :attendances, dependent: :destroy
  validates :first_name, :last_name, presence: true
  validates :remaining_sessions, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
end
