
class ReceiptCreator
  PACKAGE_PRICES = {
    "8_sessions_1_month" => 1900,
    "unlimited_1_month" => 2900,
    "24_sessions_3_months" => 5000,
    "unlimited_3_months" => 8000
  }.freeze

  REGISTRATION_FEE = 1000
  UNIFORM_PRICE = 1500
  UNIFORM_DISCOUNT_OPTIONS = [0, 10, 20, 30, 40, 50].freeze

  def initialize(
    student:,
    student_package:,
    charge_uniform: false,
    uniform_discount_percent: 0,
    new_student: false
  )
    @student = student
    @student_package = student_package
    @charge_uniform = !!ActiveModel::Type::Boolean.new.cast(charge_uniform)
    @new_student = ActiveModel::Type::Boolean.new.cast(new_student)

    @uniform_discount_percent = uniform_discount_percent.to_i
  end

  def call
    package_type = @student_package.package_type
    package_price = PACKAGE_PRICES.fetch(package_type)

    registration_fee = @new_student ? REGISTRATION_FEE : 0

    uniform_price = 0
    uniform_discount = 0
    discount_percent = 0

    if @charge_uniform
      uniform_price = UNIFORM_PRICE
      discount_percent = @uniform_discount_percent

      unless UNIFORM_DISCOUNT_OPTIONS.include?(discount_percent)
        raise ArgumentError, "Invalid uniform discount percentage"
      end

      uniform_discount = (uniform_price * discount_percent / 100.0).round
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
      uniform_discount_percent: discount_percent,
      total_amount: package_price + registration_fee + uniform_price - uniform_discount,
      registration_fee_charged: registration_fee.positive?,
      uniform_charged: @charge_uniform,
      issued_on: Date.current
    )
  end
end
