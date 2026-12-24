class CreateAttendances < ActiveRecord::Migration[7.1]
  def change
    create_table :attendances do |t|
      t.references :student, null: false, foreign_key: true
      t.datetime :attended_at, null: false
      t.integer :sessions_deducted, null: false, default: 1
      t.datetime :voided_at
      t.timestamps
    end
    add_check_constraint :attendances, "sessions_deducted = 1", name: "attendance_one_session"
    add_index :attendances, [:student_id, :attended_at]
  end
end
