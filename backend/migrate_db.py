#!/usr/bin/env python3
"""
Database migration script to update the users table schema
"""
import sqlite3
import os

DB_FILE = "app_data.db"

def migrate_database():
    print("Starting database migration...")
    
    if not os.path.exists(DB_FILE):
        print(f"Database file {DB_FILE} does not exist. Creating new database...")
        return
    
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    try:
        # Check current table structure
        cursor.execute("PRAGMA table_info(users)")
        columns = [column[1] for column in cursor.fetchall()]
        print(f"Current columns in users table: {columns}")
        
        # Add missing columns
        migrations_applied = []
        
        if 'email' not in columns:
            cursor.execute("ALTER TABLE users ADD COLUMN email TEXT")
            migrations_applied.append("Added email column")
            
        if 'picture' not in columns:
            cursor.execute("ALTER TABLE users ADD COLUMN picture TEXT")
            migrations_applied.append("Added picture column")
            
        if migrations_applied:
            conn.commit()
            print("Migrations applied:")
            for migration in migrations_applied:
                print(f"  - {migration}")
        else:
            print("No migrations needed. Database is up to date.")
            
        # Verify the final structure
        cursor.execute("PRAGMA table_info(users)")
        final_columns = [column[1] for column in cursor.fetchall()]
        print(f"Final columns in users table: {final_columns}")
        
    except Exception as e:
        print(f"Error during migration: {e}")
        conn.rollback()
    finally:
        conn.close()
    
    print("Migration completed.")

if __name__ == "__main__":
    migrate_database()