import sys
import os
import argparse
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from database import Database

def reset_user_analysis(email):
    """
    Resets analysis data for a user given their email address.
    """
    print(f"Initializing database connection...")
    db = Database()
    
    print(f"Looking up user: {email}")
    user_res = db.get_user_by_email(email)
    
    if not user_res['success']:
        print(f"Error: {user_res.get('error', 'User not found')}")
        return
        
    user = user_res['user']
    user_id = user['id']
    print(f"Found user: {user['name']} (ID: {user_id})")
    
    confirm = input(f"Are you sure you want to PERMANENTLY DELETE all analysis and card data for {email}? (y/n): ")
    if confirm.lower() != 'y':
        print("Operation cancelled.")
        return

    print("Deleting analysis data...")
    result = db.reset_user_data(user_id)
    
    if result['success']:
        print("✅ SUCCESS: User analysis data has been wiped.")
        print("The user can now log in and retake the test.")
    else:
        print(f"❌ FAILED: {result.get('error')}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Reset user analysis data.')
    parser.add_argument('email', help='Email address of the user to reset')
    
    if len(sys.argv) < 2:
        parser.print_help()
        sys.exit(1)
        
    args = parser.parse_args()
    reset_user_analysis(args.email)
