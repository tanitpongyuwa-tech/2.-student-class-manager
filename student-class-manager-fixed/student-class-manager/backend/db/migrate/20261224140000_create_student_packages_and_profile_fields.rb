class CreateStudentPackagesAndProfileFields < ActiveRecord::Migration[7.1]
  def up
    add_column :students, :nickname, :string unless column_exists?(:students, :nickname)
    add_column :students, :photo_url, :string unless column_exists?(:students, :photo_url)

    create_table :student_packages do |t|
      t.references :student, null: false, foreign_key: true
      t.string :package_type, null: false
      t.integer :total_sessions
      t.integer :remaining_sessions
      t.date :starts_on, null: false
      t.date :expires_on
      t.string :status, null: false, default: "active"
      t.string :renewal_mode, null: false, default: "restart"
      t.timestamps
    end
    add_index :student_packages, [:student_id, :status]

    add_reference :attendances, :student_package, foreign_key: true, null: true unless column_exists?(:attendances, :student_package_id)

    # Preserve each existing student's current balance as a legacy package.
    execute <<~SQL
      INSERT INTO student_packages
        (student_id, package_type, total_sessions, remaining_sessions, starts_on, expires_on, status, renewal_mode, created_at, updated_at)
      SELECT id, 'legacy', remaining_sessions, remaining_sessions, CURRENT_DATE, NULL, 'active', 'restart', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      FROM students
    SQL

    execute <<~SQL
      UPDATE attendances
      SET student_package_id = (
        SELECT student_packages.id FROM student_packages
        WHERE student_packages.student_id = attendances.student_id
        ORDER BY student_packages.id DESC LIMIT 1
      )
      WHERE student_package_id IS NULL
    SQL
  end

  def down
    remove_reference :attendances, :student_package, foreign_key: true if column_exists?(:attendances, :student_package_id)
    drop_table :student_packages if table_exists?(:student_packages)
    remove_column :students, :photo_url if column_exists?(:students, :photo_url)
    remove_column :students, :nickname if column_exists?(:students, :nickname)
  end
end
