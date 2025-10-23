import sqlite3
from typing import List, Dict

DB_FILE = "app_data.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    # Create tables if they don't exist
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT,
            email TEXT,
            picture TEXT,
            access_token TEXT,
            refresh_token TEXT
        )
    """)
    
    # Check if we need to migrate existing users table
    cursor.execute("PRAGMA table_info(users)")
    columns = [column[1] for column in cursor.fetchall()]
    
    # Add missing columns if they don't exist
    if 'email' not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN email TEXT")
    if 'picture' not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN picture TEXT")
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT,
            role TEXT,
            content TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS watchlist (
            user_id TEXT,
            ticker TEXT,
            quantity REAL DEFAULT 0,
            purchase_price REAL DEFAULT 0,
            date_added DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(user_id, ticker)
        )
    """)
    
    # Check if we need to migrate existing watchlist table
    cursor.execute("PRAGMA table_info(watchlist)")
    watchlist_columns = [column[1] for column in cursor.fetchall()]
    
    # Add missing columns if they don't exist
    if 'quantity' not in watchlist_columns:
        cursor.execute("ALTER TABLE watchlist ADD COLUMN quantity REAL DEFAULT 0")
    if 'purchase_price' not in watchlist_columns:
        cursor.execute("ALTER TABLE watchlist ADD COLUMN purchase_price REAL DEFAULT 0")
    if 'date_added' not in watchlist_columns:
        cursor.execute("ALTER TABLE watchlist ADD COLUMN date_added DATETIME DEFAULT CURRENT_TIMESTAMP")
    conn.commit()
    conn.close()

def add_message(user_id: str, role: str, content: str):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("INSERT INTO messages (user_id, role, content) VALUES (?, ?, ?)",
                   (user_id, role, content))
    conn.commit()
    conn.close()

def get_messages(user_id: str, limit: int = 20) -> List[Dict]:
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT role, content FROM messages WHERE user_id=? ORDER BY id DESC LIMIT ?",
                   (user_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [{"role": r[0], "content": r[1]} for r in rows]

def add_ticker(user_id: str, ticker: str):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("INSERT OR IGNORE INTO watchlist (user_id, ticker) VALUES (?, ?)",
                   (user_id, ticker))
    conn.commit()
    conn.close()

def get_watchlist(user_id: str) -> List[str]:
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT ticker FROM watchlist WHERE user_id=?", (user_id,))
    rows = cursor.fetchall()
    conn.close()
    return [r[0] for r in rows]

def save_user_tokens(user_id: str, access_token: str, refresh_token: str, email: str = None, name: str = None, picture: str = None):
    """
    Save or update a user's access and refresh tokens in the database.
    """
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO users (id, name, email, picture, access_token, refresh_token)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            name=excluded.name,
            email=excluded.email,
            picture=excluded.picture,
            access_token=excluded.access_token,
            refresh_token=excluded.refresh_token
    """, (user_id, name, email, picture, access_token, refresh_token))
    conn.commit()
    conn.close()


def get_user(user_id: str):
    """
    Retrieve stored user credentials (tokens) from the database.
    Returns a dict with 'access_token' and 'refresh_token' or None if not found.
    """
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT access_token, refresh_token FROM users WHERE id=?", (user_id,))
    row = cursor.fetchone()
    conn.close()

    if row:
        return {"access_token": row[0], "refresh_token": row[1]}
    return None


def get_user_by_id(user_id: str):
    """
    Retrieve user information including profile data.
    """
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, email, picture, access_token, refresh_token FROM users WHERE id=?", (user_id,))
    row = cursor.fetchone()
    conn.close()

    if row:
        return {
            "id": row[0],
            "name": row[1],
            "email": row[2],
            "picture": row[3],
            "access_token": row[4],
            "refresh_token": row[5]
        }
    return None


def get_user_watchlist(user_id: str) -> List[Dict]:
    """
    Get user's stock watchlist with quantities and purchase prices
    """
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("""
        SELECT ticker, quantity, purchase_price, date_added 
        FROM watchlist 
        WHERE user_id=? 
        ORDER BY date_added
    """, (user_id,))
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "ticker": row[0],
            "quantity": row[1] or 0,
            "purchase_price": row[2] or 0,
            "date_added": row[3]
        }
        for row in rows
    ]


def add_to_watchlist(user_id: str, ticker: str, quantity: float = 0, purchase_price: float = 0):
    """
    Add a stock ticker to user's watchlist with quantity and purchase price
    """
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT OR REPLACE INTO watchlist (user_id, ticker, quantity, purchase_price, date_added) 
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    """, (user_id, ticker, quantity, purchase_price))
    conn.commit()
    conn.close()


def update_watchlist_position(user_id: str, ticker: str, quantity: float, purchase_price: float = None):
    """
    Update quantity and optionally purchase price for a watchlist position
    """
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    if purchase_price is not None:
        cursor.execute("""
            UPDATE watchlist 
            SET quantity = ?, purchase_price = ? 
            WHERE user_id = ? AND ticker = ?
        """, (quantity, purchase_price, user_id, ticker))
    else:
        cursor.execute("""
            UPDATE watchlist 
            SET quantity = ? 
            WHERE user_id = ? AND ticker = ?
        """, (quantity, user_id, ticker))
    
    conn.commit()
    conn.close()


def remove_from_watchlist(user_id: str, ticker: str):
    """
    Remove a stock ticker from user's watchlist
    """
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM watchlist WHERE user_id=? AND ticker=?", (user_id, ticker))
    conn.commit()
    conn.close()
