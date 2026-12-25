class CreateReceiptNumberSequence < ActiveRecord::Migration[7.1]
  def up
    execute "CREATE SEQUENCE receipt_number_seq START WITH 1 INCREMENT BY 1"
  end

  def down
    execute "DROP SEQUENCE IF EXISTS receipt_number_seq"
  end
end