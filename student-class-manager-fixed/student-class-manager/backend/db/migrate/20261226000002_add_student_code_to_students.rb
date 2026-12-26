class AddStudentCodeToStudents < ActiveRecord::Migration[7.1]
  def up
    add_column :students, :student_code, :string

    execute <<~SQL
      UPDATE students
      SET student_code = 'STD-' || LPAD(id::text, 6, '0')
    SQL

    change_column_null :students, :student_code, false
    add_index :students, :student_code, unique: true
  end

  def down
    remove_index :students, :student_code
    remove_column :students, :student_code
  end
end
