class CreateStudents < ActiveRecord::Migration[7.1]
  def change
    create_table :students do |t|
      t.string :first_name, null: false
      t.string :last_name, null: false
      t.integer :age
      t.integer :remaining_sessions, null: false, default: 0
      t.timestamps
    end
  end
end
