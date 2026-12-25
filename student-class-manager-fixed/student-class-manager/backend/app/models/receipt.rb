class Receipt < ApplicationRecord
  belongs_to :student
  belongs_to :student_package, optional: true

  validates :receipt_number, presence: true, uniqueness: true
  validates :package_type, :package_label, presence: true
  validates :total_amount, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  before_validation :generate_receipt_number, on: :create

  private

  def generate_receipt_number
    return if receipt_number.present?

    number = ActiveRecord::Base.connection
      .select_value("SELECT nextval('receipt_number_seq')")

    self.receipt_number = format("RCT-%06d", number)
  end
end