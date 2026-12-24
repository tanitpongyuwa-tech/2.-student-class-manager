class CreateAttendances < ActiveRecord::Migration[7.1]
  def change
    create_table :attendances do |t|
      t.references :student, null: false, foreign_key: true
      t.datetime :attended_at, null: false
      t.integer :sessions_deducted, null: false, default: 1
      t.datetime :voided_at
      t.timestamps
    end
  end
end
