
class AddUniformDiscountPercentToReceipts < ActiveRecord::Migration[7.1]
  def change
    add_column :receipts, :uniform_discount_percent, :integer, default: 0, null: false
  end
end
