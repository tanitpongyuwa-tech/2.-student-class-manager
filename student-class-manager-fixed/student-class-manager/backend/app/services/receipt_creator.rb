
class ReceiptCreator
  PACKAGE_PRICES = {
    "8_sessions_1_month" => 1900,
    "unlimited_1_month" => 2900,
    "24_sessions_3_months" => 5000,
    "unlimited_3_months" => 8000
  }.freeze

  REGISTRATION_FEE = 1000
  UNIFORM_PRICE = 1500
  THREE_MONTH_UNIFORM_DISCOUNT = 300

  def initialize(student:, student_package:, charge_uniform: false, new_student: false)
    @student = student
    @student_package = student_package
    @charge_uniform = !!ActiveModel::Type::Boolean.new.cast(charge_uniform)
    @new_student = ActiveModel::Type::Boolean.new.cast(new_student)
  end

  def call
    package_type = @student_package.package_type
    package_price = PACKAGE_PRICES.fetch(package_type)

    registration_fee = @new_student ? REGISTRATION_FEE : 0

    uniform_price = 0
    uniform_discount = 0

    if @charge_uniform
      uniform_price = UNIFORM_PRICE

      if package_type.end_with?("_3_months")
        uniform_discount = THREE_MONTH_UNIFORM_DISCOUNT
      end
    end

    Receipt.create!(
      student: @student,
      student_package: @student_package,
      package_type: package_type,
      package_label: @student_package.label,
      package_price: package_price,
      registration_fee: registration_fee,
      uniform_price: uniform_price,
      uniform_discount: uniform_discount,
      total_amount: package_price + registration_fee + uniform_price - uniform_discount,
      registration_fee_charged: registration_fee.positive?,
      uniform_charged: @charge_uniform,
      issued_on: Date.current
    )
  end
end
