class CreateStudents < ActiveRecord::Migration[7.1]
  def change
    create_table :students do |t|
      t.string :first_name, null: false
      t.string :last_name, null: false
      t.integer :age, null: false
      t.integer :remaining_sessions, null: false, default: 0
      t.timestamps
    end
    add_check_constraint :students, "age >= 0", name: "students_age_nonnegative"
    add_check_constraint :students, "remaining_sessions >= 0", name: "students_sessions_nonnegative"
  end
end
