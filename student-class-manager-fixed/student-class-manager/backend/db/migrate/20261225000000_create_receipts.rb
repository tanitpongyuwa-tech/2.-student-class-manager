class CreateReceipts < ActiveRecord::Migration[7.1]
  def change
    create_table :receipts do |t|
      t.references :student, null: false, foreign_key: true
      t.references :student_package, null: true, foreign_key: true

      t.string :receipt_number, null: false
      t.string :package_type, null: false
      t.string :package_label, null: false

      t.integer :package_price, null: false, default: 0
      t.integer :registration_fee, null: false, default: 0
      t.integer :uniform_price, null: false, default: 0
      t.integer :uniform_discount, null: false, default: 0
      t.integer :total_amount, null: false, default: 0

      t.boolean :registration_fee_charged, null: false, default: false
      t.boolean :uniform_charged, null: false, default: false

      t.date :issued_on, null: false
      t.timestamps
    end

    add_index :receipts, :receipt_number, unique: true
    add_index :receipts, [:student_id, :issued_on]
  end
end