class AddRegistrationFeeDueToStudents < ActiveRecord::Migration[7.1]
  def change
    add_column :students, :registration_fee_due,
               :boolean, null: false, default: false
  end
end