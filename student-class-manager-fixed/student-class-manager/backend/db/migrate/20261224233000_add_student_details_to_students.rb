class AddStudentDetailsToStudents < ActiveRecord::Migration[7.1]
  def change
    add_column :students, :school, :string
    add_column :students, :guardian_phone, :string
    add_column :students, :notes, :text
    add_column :students, :status, :string, default: "active", null: false
  end
end